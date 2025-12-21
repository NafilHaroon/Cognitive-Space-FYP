import sys
import os
import time
from pathlib import Path
from datetime import datetime

# Add parent directory to path for imports
current_dir = Path(__file__).parent
parent_dir = current_dir.parent
sys.path.insert(0, str(parent_dir))
sys.path.insert(0, str(current_dir))

from fastapi import FastAPI, UploadFile, File, WebSocket, WebSocketDisconnect, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import shutil
import json
import asyncio

# Import enhanced logging
from logger_config import get_logger

# Import local modules
try:
    from parser import parse_pdf_to_chunks
    from faiss_store import embed_and_store_faiss, query_faiss
    # Use zero-impact fine-tuned answer generator
    from models.zero_impact_finetuned_answer import generate_answer
except ImportError as e:
    print(f"Import error: {e}")
    print("Current working directory:", os.getcwd())
    print("Python path:", sys.path)
    raise

app = FastAPI()

# Initialize logger
logger = get_logger()

# Request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    client_ip = request.client.host if request.client else "unknown"
    
    response = await call_next(request)
    
    process_time = time.time() - start_time
    
    # Log endpoint access
    logger.log_endpoint_access(
        endpoint=str(request.url.path),
        method=request.method,
        status_code=response.status_code,
        response_time=process_time,
        client_ip=client_ip
    )
    
    return response

class QueryRequest(BaseModel):
    user_query: str
    pdf_name: str
    top_k: int = 15

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.post("/upload")
def upload_pdf(file: UploadFile = File(...), request: Request = None):
    start_time = time.time()
    client_ip = request.client.host if request and request.client else "unknown"
    
    try:
        # Get file size
        file.file.seek(0, 2)  # Seek to end
        file_size = file.file.tell()
        file.file.seek(0)  # Reset to beginning
        
        filename = os.path.basename(file.filename) if file.filename else "unknown"
        
        # Log upload start
        logger.log_upload_start(filename, file_size, client_ip)
        
        # Create all necessary directories for enhanced system
        directories = {
            "pdfs_dir": os.path.join("semantic-qa-fyp", "pdfs"),
            "chunks_dir": "chunks",
            "faiss_dir": "faiss_indexes",
            "models_dir": "models/finetuned_flant5",
            "cache_dir": "cache",
            "logs_dir": "logs",
            "temp_dir": "temp"
        }
        
        # Create all directories
        logger.log_upload_step("Creating directories", {"count": len(directories)})
        for dir_name, dir_path in directories.items():
            os.makedirs(dir_path, exist_ok=True)
        
        if not filename or filename == "unknown":
            error_msg = "No file selected for upload."
            logger.log_upload_error(filename, error_msg, "filename_validation")
            return JSONResponse(status_code=400, content={"error": error_msg})
        
        # Validate file type
        if not filename.lower().endswith('.pdf'):
            error_msg = "Only PDF files are allowed."
            logger.log_upload_error(filename, error_msg, "file_type_validation")
            return JSONResponse(status_code=400, content={"error": error_msg})
        
        pdf_path = os.path.join(directories["pdfs_dir"], filename)
        
        # Save PDF file
        logger.log_upload_step("Saving PDF file", {"path": pdf_path})
        with open(pdf_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Parse and chunk the PDF
        logger.log_upload_step("Parsing PDF into chunks", {"pdf_path": pdf_path})
        parse_pdf_to_chunks(pdf_path, directories["chunks_dir"])
        
        # Find the latest chunk file for this PDF
        pdf_base_name = os.path.splitext(filename)[0].replace(' ', '_')
        chunk_files = [f for f in os.listdir(directories["chunks_dir"]) if f.startswith(pdf_base_name)]
        
        if not chunk_files:
            error_msg = "No chunk file found after parsing."
            logger.log_upload_error(filename, error_msg, "chunk_file_search")
            return JSONResponse(status_code=500, content={"error": error_msg})
        
        latest_chunk_file = max(chunk_files, key=lambda f: os.path.getctime(os.path.join(directories["chunks_dir"], f)))
        chunk_json_path = os.path.join(directories["chunks_dir"], latest_chunk_file)
        
        logger.log_upload_step("Loading chunks from file", {"chunk_file": latest_chunk_file})
        with open(chunk_json_path, 'r', encoding='utf-8') as f:
            chunks = json.load(f)
        
        # Create FAISS index and store
        logger.log_upload_step("Creating FAISS index", {"chunks_count": len(chunks)})
        embed_and_store_faiss(pdf_base_name, chunks, directories["faiss_dir"])
        
        # Trigger immediate background training
        training_triggered = False
        try:
            logger.log_upload_step("Triggering background training", {"pdf_name": pdf_base_name})
            from models.immediate_background_finetuner import get_immediate_finetuner
            immediate_finetuner = get_immediate_finetuner()
            immediate_finetuner.trigger_immediate_training(pdf_base_name)
            training_triggered = True
            logger.log_training_start(pdf_base_name, len(chunks))
        except Exception as training_error:
            logger.log_training_error(pdf_base_name, str(training_error), "training_trigger")
            training_triggered = False
        
        processing_time = time.time() - start_time
        
        # Log successful upload
        logger.log_upload_success(
            filename, pdf_base_name, len(chunks), 
            training_triggered, processing_time
        )
        
        return {
            "message": f"Uploaded, parsed, and embedded {filename}", 
            "pdf_name": pdf_base_name,
            "success": True,
            "chunks_created": len(chunks),
            "training_triggered": training_triggered,
            "directories_created": list(directories.keys()),
            "processing_time": round(processing_time, 2)
        }
        
    except Exception as e:
        processing_time = time.time() - start_time
        error_msg = str(e)
        
        # Log upload error
        logger.log_upload_error(filename, error_msg, "general_exception")
        
        # Log system error
        logger.log_system_error(
            "upload_endpoint", 
            error_msg, 
            {"filename": filename, "processing_time": processing_time}
        )
        
        import traceback
        logger.error_logger.error(f"UPLOAD EXCEPTION - {filename} - {traceback.format_exc()}")
        
        return JSONResponse(status_code=500, content={"error": error_msg})

@app.get("/pdfs")
def list_pdfs():
    faiss_dir = "faiss_indexes"
    if not os.path.exists(faiss_dir):
        return {"pdf_names": []}
    
    pdf_names = [f[:-6] for f in os.listdir(faiss_dir) if f.endswith(".index")]
    return {"pdf_names": pdf_names}

class AnswerRequest(BaseModel):
    user_query: str
    pdf_name: str
    top_k: int = 10

@app.post("/answer")
def answer_endpoint(request: AnswerRequest, http_request: Request = None):
    """
    Unified answer endpoint with automatic caching
    Operation sequence:
    1. Check cache first
    2. If cache hit, return cached answer
    3. If cache miss, generate new answer and cache it
    """
    start_time = time.time()
    client_ip = http_request.client.host if http_request and http_request.client else "unknown"
    
    try:
        # Log answer generation start
        logger.log_answer_start(
            request.user_query, request.pdf_name, request.top_k, client_ip
        )
        
        # Step 1: Verify the FAISS index exists
        faiss_dir = "faiss_indexes"
        index_path = os.path.join(faiss_dir, f"{request.pdf_name}.index")
        meta_path = os.path.join(faiss_dir, f"{request.pdf_name}_meta.json")
        
        logger.log_answer_step("Verifying FAISS index", {
            "pdf_name": request.pdf_name,
            "index_path": index_path,
            "meta_path": meta_path
        })
        
        if not os.path.exists(index_path) or not os.path.exists(meta_path):
            error_msg = f"FAISS index not found for PDF: {request.pdf_name}"
            logger.log_answer_error(request.user_query, request.pdf_name, error_msg, "faiss_index_verification")
            return JSONResponse(status_code=404, content={"error": error_msg})
        
        # Step 2: Query FAISS for relevant chunks
        logger.log_answer_step("Querying FAISS for relevant chunks", {
            "pdf_name": request.pdf_name,
            "top_k": request.top_k
        })
        
        matched_chunks = query_faiss(request.pdf_name, request.user_query, 4, faiss_dir)  # Reduced to 4 chunks for maximum speed
        
        if not matched_chunks:
            error_msg = "No relevant chunks found for the query."
            logger.log_answer_error(request.user_query, request.pdf_name, error_msg, "chunk_retrieval")
            return JSONResponse(status_code=404, content={"error": error_msg})
        
        logger.log_answer_step("Chunks retrieved successfully", {
            "chunks_count": len(matched_chunks),
            "chunk_headings": [chunk.get("heading", "Unknown") for chunk in matched_chunks[:3]]
        })
        
        # Step 3: Generate answer with caching (unified approach)
        logger.log_answer_step("Generating answer with caching", {
            "query_length": len(request.user_query),
            "context_chunks": len(matched_chunks)
        })
        
        # Use the unified CAG system for answer generation
        from models.cag_answer import generate_answer_cached
        result = generate_answer_cached(request.user_query, matched_chunks, request.pdf_name)
        
        # Log cache hit/miss
        if result['cached']:
            logger.log_cache_hit(
                result.get('query_hash', 'unknown'), 
                result['access_count'], 
                result['total_time']
            )
        else:
            logger.log_cache_miss(
                result.get('query_hash', 'unknown'), 
                result['generation_time']
            )
            logger.log_cache_store(
                result.get('query_hash', 'unknown'), 
                len(result['answer'])
            )
        
        # Log successful answer generation
        logger.log_answer_success(
            request.user_query, request.pdf_name, len(result['answer']), 
            result['generation_time'], cached=result['cached'], 
            access_count=result['access_count']
        )
        
        # Log performance metrics
        logger.log_performance_metric(
            "answer_generation_time", result['generation_time'], "s",
            {"pdf_name": request.pdf_name, "cached": result['cached']}
        )
        
        logger.log_performance_metric(
            "answer_total_time", result['total_time'], "s",
            {"pdf_name": request.pdf_name, "cached": result['cached']}
        )
        
        # Return unified response
        return {
            "answer": result['answer'], 
            "success": True,
            "cached": result['cached'],
            "generation_time": result['generation_time'],
            "total_time": result['total_time'],
            "access_count": result['access_count'],
            "chunks_used": len(matched_chunks),
            "query_hash": result.get('query_hash', 'unknown')
        }
        
    except Exception as e:
        generation_time = time.time() - start_time
        error_msg = str(e)
        
        # Log answer error
        logger.log_answer_error(request.user_query, request.pdf_name, error_msg, "general_exception")
        
        # Log system error
        logger.log_system_error(
            "answer_endpoint", 
            error_msg, 
            {
                "query": request.user_query[:100], 
                "pdf_name": request.pdf_name,
                "generation_time": generation_time
            }
        )
        
        import traceback
        logger.error_logger.error(f"ANSWER EXCEPTION - {request.pdf_name} - {traceback.format_exc()}")
        
        return JSONResponse(status_code=500, content={"error": error_msg})

# WebSocket endpoint for real-time chatbot responses
@app.websocket("/ws/answer")
async def websocket_answer_endpoint(websocket: WebSocket):
    await websocket.accept()
    
    try:
        # Receive query data
        data = await websocket.receive_json()
        user_query = data.get("user_query")
        pdf_name = data.get("pdf_name")
        top_k = data.get("top_k", 15)
        
        if not user_query or not pdf_name:
            await websocket.send_json({
                "type": "error",
                "error": "Missing required fields: user_query and pdf_name"
            })
            return
        
        # Send progress updates
        await websocket.send_json({
            "type": "progress",
            "progress": "Verifying FAISS index...",
            "percentage": 10
        })
        
        # Verify the FAISS index exists
        faiss_dir = "faiss_indexes"
        index_path = os.path.join(faiss_dir, f"{pdf_name}.index")
        meta_path = os.path.join(faiss_dir, f"{pdf_name}_meta.json")
        
        if not os.path.exists(index_path) or not os.path.exists(meta_path):
            await websocket.send_json({
                "type": "error",
                "error": f"FAISS index not found for PDF: {pdf_name}"
            })
            return
        
        await websocket.send_json({
            "type": "progress",
            "progress": "Loading FAISS index...",
            "percentage": 20
        })
        
        # Load FAISS index (this is CPU intensive, so we run it in a thread)
        import concurrent.futures
        with concurrent.futures.ThreadPoolExecutor() as executor:
            future = executor.submit(query_faiss, pdf_name, user_query, top_k, faiss_dir)
            
            # Wait for FAISS query with progress updates
            while not future.done():
                await websocket.send_json({
                    "type": "progress",
                    "progress": "Searching for relevant content...",
                    "percentage": 40
                })
                await asyncio.sleep(0.5)
            
            matched_chunks = future.result()
        
        if not matched_chunks:
            await websocket.send_json({
                "type": "error",
                "error": "No relevant chunks found for the query."
            })
            return
        
        await websocket.send_json({
            "type": "progress",
            "progress": "Generating AI response...",
            "percentage": 60
        })
        
        # Generate answer (this is also CPU intensive)
        with concurrent.futures.ThreadPoolExecutor() as executor:
            future = executor.submit(generate_answer, user_query, matched_chunks)
            
            # Wait for answer generation with progress updates
            while not future.done():
                await websocket.send_json({
                    "type": "progress",
                    "progress": "AI is crafting the perfect answer...",
                    "percentage": 80
                })
                await asyncio.sleep(0.5)
            
            final_answer = future.result()
        
        # Send final response
        await websocket.send_json({
            "type": "complete",
            "data": {
                "answer": final_answer,
                "success": True,
                "chunks_used": len(matched_chunks)
            },
            "percentage": 100
        })
        
    except WebSocketDisconnect:
        print("WebSocket client disconnected")
    except Exception as e:
        import traceback
        print("WebSocket error:", e)
        traceback.print_exc()
        try:
            await websocket.send_json({
                "type": "error",
                "error": str(e)
            })
        except:
            pass
    finally:
        try:
            await websocket.close()
        except:
            pass

# Add new endpoints for enhanced features

# Removed /answer/cached endpoint - now unified with /answer

@app.get("/cache/stats")
def cache_stats():
    """Get cache statistics"""
    try:
        logger.cache_logger.info("📊 Cache statistics requested")
        
        from models.cag_answer import get_cache_statistics
        stats = get_cache_statistics()
        
        logger.cache_logger.info(f"📊 Cache statistics retrieved - Total cached: {stats.get('total_cached_answers', 0)}, Total accesses: {stats.get('total_cache_accesses', 0)}")
        
        return {"success": True, "stats": stats}
    except Exception as e:
        logger.cache_logger.error(f"❌ Cache stats error: {str(e)}")
        logger.log_system_error("cache_stats", str(e), {"endpoint": "cache_stats"})
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/cache/clear")
def clear_cache():
    """Clear all cached answers"""
    try:
        logger.cache_logger.info("🗑️ Cache clear requested")
        
        import sqlite3
        conn = sqlite3.connect("cache/cag_cache.db")
        cursor = conn.cursor()
        
        # Get count before deletion for logging
        cursor.execute('SELECT COUNT(*) FROM answer_cache')
        count_before = cursor.fetchone()[0]
        
        cursor.execute('DELETE FROM answer_cache')
        deleted_count = cursor.rowcount
        conn.commit()
        conn.close()
        
        logger.cache_logger.info(f"🗑️ Cache cleared successfully - Deleted {deleted_count} cached answers")
        
        return {
            "success": True, 
            "message": f"Cleared {deleted_count} cached answers"
        }
    except Exception as e:
        logger.cache_logger.error(f"❌ Cache clear error: {str(e)}")
        logger.log_system_error("cache_clear", str(e), {"endpoint": "cache_clear"})
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.get("/training/immediate/status")
def immediate_training_status():
    """Get immediate training status"""
    try:
        logger.training_logger.info("📊 Training status requested")
        
        from models.immediate_background_finetuner import get_immediate_finetuner
        immediate_finetuner = get_immediate_finetuner()
        status = immediate_finetuner.get_training_status()
        
        logger.training_logger.info(f"📊 Training status retrieved - Queue: {status.get('queue_size', 0)}, Training: {status.get('is_training', False)}")
        
        return {"success": True, "status": status}
    except Exception as e:
        logger.log_training_error("status_check", str(e), "status_retrieval")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.get("/model/status")
def model_status():
    """Get detailed model status including fine-tuning information"""
    try:
        logger.training_logger.info("🔍 Model status requested")
        
        import os
        import json
        from datetime import datetime
        
        model_dir = "models/finetuned_flant5"
        config_path = os.path.join(model_dir, "training_config.json")
        
        # Check if fine-tuned model exists
        model_files = []
        if os.path.exists(model_dir):
            model_files = [f for f in os.listdir(model_dir) 
                          if f.endswith(('.bin', '.safetensors', '.h5', '.msgpack'))]
        
        # Load training config
        config = {}
        if os.path.exists(config_path):
            try:
                with open(config_path, "r", encoding="utf-8") as f:
                    config = json.load(f)
            except Exception as e:
                logger.training_logger.warning(f"⚠️ Could not read training config: {e}")
        
        # Determine model status
        is_finetuned = len(model_files) > 0 or config.get("total_training_sessions", 0) > 0
        model_type = "incremental-fine-tuned" if config.get("model_type") == "flan_t5_incremental_finetuned" else ("fine-tuned" if is_finetuned else "base")
        
        status = {
            "model_type": model_type,
            "is_finetuned": is_finetuned,
            "base_model": config.get("base_model", "google/flan-t5-large"),
            "last_trained_pdf": config.get("last_trained_pdf", "none"),
            "last_updated": config.get("last_updated", "never"),
            "model_files_count": len(model_files),
            "model_files": model_files,
            "use_lora": config.get("use_lora", False),
            "lora_rank": config.get("lora_rank", 16),
            "lora_alpha": config.get("lora_alpha", 32),
            "status": config.get("status", "ready_for_training"),
            "total_training_sessions": config.get("total_training_sessions", 0),
            "training_history": config.get("training_history", [])
        }
        
        logger.training_logger.info(f"🔍 Model status retrieved - Type: {model_type}, Sessions: {status['total_training_sessions']}")
        
        return {"success": True, "model_status": status}
    except Exception as e:
        logger.log_training_error("model_status_check", str(e), "model_status_retrieval")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.get("/model/training-history")
def training_history():
    """Get complete training history of the model"""
    try:
        logger.training_logger.info("📚 Training history requested")
        
        import os
        import json
        from datetime import datetime
        
        model_dir = "models/finetuned_flant5"
        config_path = os.path.join(model_dir, "training_config.json")
        
        # Load training config
        config = {}
        if os.path.exists(config_path):
            try:
                with open(config_path, "r", encoding="utf-8") as f:
                    config = json.load(f)
            except Exception as e:
                logger.training_logger.warning(f"⚠️ Could not read training config: {e}")
        
        training_history = config.get("training_history", [])
        
        # Calculate statistics
        total_sessions = len(training_history)
        total_chunks = sum(entry.get("chunks_used", 0) for entry in training_history)
        unique_pdfs = len(set(entry.get("pdf_name", "") for entry in training_history))
        
        # Get recent training sessions (last 10)
        recent_sessions = training_history[-10:] if training_history else []
        
        history_data = {
            "total_training_sessions": total_sessions,
            "total_chunks_trained": total_chunks,
            "unique_pdfs_trained": unique_pdfs,
            "model_type": config.get("model_type", "base"),
            "base_model": config.get("base_model", "google/flan-t5-large"),
            "last_training": training_history[-1] if training_history else None,
            "recent_sessions": recent_sessions,
            "complete_history": training_history,
            "training_statistics": {
                "average_chunks_per_session": total_chunks / total_sessions if total_sessions > 0 else 0,
                "most_trained_pdf": max(set(entry.get("pdf_name", "") for entry in training_history), 
                                      key=lambda x: sum(1 for entry in training_history if entry.get("pdf_name") == x)) if training_history else None,
                "first_training": training_history[0] if training_history else None,
                "last_training": training_history[-1] if training_history else None
            }
        }
        
        logger.training_logger.info(f"📚 Training history retrieved - Sessions: {total_sessions}, PDFs: {unique_pdfs}")
        
        return {"success": True, "training_history": history_data}
    except Exception as e:
        logger.log_training_error("training_history_check", str(e), "training_history_retrieval")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/training/immediate/trigger")
def trigger_immediate_training(request: dict):
    """Manually trigger immediate training for a specific PDF"""
    try:
        pdf_name = request.get("pdf_name")
        if not pdf_name:
            logger.log_training_error("manual_trigger", "pdf_name is required", "validation")
            return JSONResponse(status_code=400, content={"error": "pdf_name is required"})
        
        logger.log_training_step("Manual training trigger requested", {"pdf_name": pdf_name})
        
        from models.immediate_background_finetuner import get_immediate_finetuner
        immediate_finetuner = get_immediate_finetuner()
        immediate_finetuner.trigger_immediate_training(pdf_name)
        
        logger.log_training_step("Manual training triggered successfully", {"pdf_name": pdf_name})
        
        return {
            "success": True, 
            "message": f"Immediate training triggered for PDF: {pdf_name}"
        }
    except Exception as e:
        logger.log_training_error("manual_trigger", str(e), "trigger_execution")
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.get("/training/immediate/queue")
def get_training_queue():
    """Get current training queue status"""
    try:
        logger.training_logger.info("📋 Training queue status requested")
        
        from models.immediate_background_finetuner import get_immediate_finetuner
        immediate_finetuner = get_immediate_finetuner()
        queue_size = immediate_finetuner.training_queue.qsize()
        
        status = "active" if queue_size > 0 else "idle"
        logger.training_logger.info(f"📋 Training queue status - Size: {queue_size}, Status: {status}")
        
        return {
            "success": True,
            "queue_size": queue_size,
            "status": status
        }
    except Exception as e:
        logger.log_training_error("queue_check", str(e), "queue_retrieval")
        return JSONResponse(status_code=500, content={"error": str(e)})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000) 