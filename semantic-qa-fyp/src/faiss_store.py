import os
import json
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from pathlib import Path

def embed_and_store_faiss(pdf_name, chunks, output_dir="faiss_indexes"):
    os.makedirs(output_dir, exist_ok=True)
    # Generate embeddings
    model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
    documents = [chunk["content"] for chunk in chunks]
    embeddings = model.encode(documents)
    # Save FAISS index
    dim = embeddings.shape[1]
    index = faiss.IndexFlatL2(dim)
    index.add(np.array(embeddings, dtype=np.float32))
    index_path = os.path.join(output_dir, f"{pdf_name}.index")
    faiss.write_index(index, index_path)
    # Save metadata
    meta_path = os.path.join(output_dir, f"{pdf_name}_meta.json")
    with open(meta_path, 'w', encoding='utf-8') as f:
        json.dump(chunks, f, ensure_ascii=False, indent=2)
    print(f"✅ FAISS index and metadata saved for {pdf_name}")

def query_faiss(pdf_name, user_query, top_k=15, output_dir="faiss_indexes"):
    # Load FAISS index
    index_path = os.path.join(output_dir, f"{pdf_name}.index")
    meta_path = os.path.join(output_dir, f"{pdf_name}_meta.json")
    if not os.path.exists(index_path) or not os.path.exists(meta_path):
        print(f"[FAISS QUERY ERROR] Index or metadata not found for {pdf_name}")
        return []
    index = faiss.read_index(index_path)
    with open(meta_path, 'r', encoding='utf-8') as f:
        chunks = json.load(f)
    
    # Enhanced query processing for better semantic matching
    model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
    
    # Query enhancement for better semantic matching
    enhanced_query = user_query
    
    # Enhance cerebral cortex queries
    if any(keyword in user_query.lower() for keyword in ['cerebral cortex', 'cortex', 'sensory', 'motor', 'processing']):
        enhanced_query = f"{user_query} cortical processing sensory input motor output brain regions"
        print(f"🎯 Enhanced cortex query: {enhanced_query}")
    
    # Enhance consciousness-related queries
    elif any(keyword in user_query.lower() for keyword in ['conscious', 'unconscious', 'awareness', 'mental processes']):
        enhanced_query = f"{user_query} cognitive processes mental awareness conscious unconscious"
        print(f"🎯 Enhanced consciousness query: {enhanced_query}")
    
    # Enhance memory-related queries
    elif any(keyword in user_query.lower() for keyword in ['memory', 'remember', 'recall', 'forget']):
        enhanced_query = f"{user_query} memory formation storage retrieval hippocampus"
        print(f"🎯 Enhanced memory query: {enhanced_query}")
    
    # Enhance perception queries
    elif any(keyword in user_query.lower() for keyword in ['perception', 'perceive', 'sensation', 'visual', 'auditory']):
        enhanced_query = f"{user_query} sensory perception visual auditory processing"
        print(f"🎯 Enhanced perception query: {enhanced_query}")
    
    query_vec = model.encode([enhanced_query]).astype(np.float32)
    D, I = index.search(query_vec, top_k)
    matched_chunks = [chunks[i] for i in I[0]]
    
    # Log the retrieved chunks for debugging
    print(f"📚 Retrieved chunks: {[chunk['heading'] for chunk in matched_chunks[:3]]}")
    
    return matched_chunks

# Example usage
if __name__ == "__main__":
    # Example: embed and store
    # with open("../chunks/BEHAVIORAL PSYCHOLOGY AND CONDITIONING_1753452509.json", "r", encoding="utf-8") as f:
    #     chunks = json.load(f)
    # embed_and_store_faiss("BEHAVIORAL_PSYCHOLOGY_AND_CONDITIONING", chunks)
    # Example: query
    results = query_faiss("BEHAVIORAL_PSYCHOLOGY_AND_CONDITIONING", "What is the significance of attachment in early childhood development?", top_k=5)
    for i, chunk in enumerate(results):
        print(f"{i+1}. [{chunk['heading']}]: {chunk['content'][:200]}...") 