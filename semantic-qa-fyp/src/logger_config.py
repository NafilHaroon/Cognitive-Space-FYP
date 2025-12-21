#!/usr/bin/env python3
"""
Comprehensive Logging Configuration for Semantic QA System
Provides detailed logging for all endpoints and critical operations
"""

import os
import logging
import json
from datetime import datetime
from pathlib import Path
from typing import Dict, Any

class SemanticQALogger:
    """
    Enhanced logging system for Semantic QA endpoints
    """
    
    def __init__(self, log_dir: str = "logs"):
        self.log_dir = log_dir
        os.makedirs(log_dir, exist_ok=True)
        self._setup_loggers()
    
    def _setup_loggers(self):
        """Setup different loggers for different components"""
        
        # Main application logger
        self.app_logger = self._create_logger(
            "semantic_qa_app",
            os.path.join(self.log_dir, "application.log"),
            level=logging.INFO
        )
        
        # Upload endpoint logger
        self.upload_logger = self._create_logger(
            "upload_endpoint",
            os.path.join(self.log_dir, "upload.log"),
            level=logging.INFO
        )
        
        # Answer endpoint logger
        self.answer_logger = self._create_logger(
            "answer_endpoint",
            os.path.join(self.log_dir, "answer.log"),
            level=logging.INFO
        )
        
        # Training logger
        self.training_logger = self._create_logger(
            "training_system",
            os.path.join(self.log_dir, "training.log"),
            level=logging.INFO
        )
        
        # Cache logger
        self.cache_logger = self._create_logger(
            "cache_system",
            os.path.join(self.log_dir, "cache.log"),
            level=logging.INFO
        )
        
        # Error logger
        self.error_logger = self._create_logger(
            "error_handler",
            os.path.join(self.log_dir, "errors.log"),
            level=logging.ERROR
        )
        
        # Performance logger
        self.performance_logger = self._create_logger(
            "performance",
            os.path.join(self.log_dir, "performance.log"),
            level=logging.INFO
        )
    
    def _create_logger(self, name: str, log_file: str, level: int = logging.INFO) -> logging.Logger:
        """Create a logger with file and console handlers"""
        logger = logging.getLogger(name)
        logger.setLevel(level)
        
        # Clear existing handlers
        logger.handlers.clear()
        
        # File handler
        file_handler = logging.FileHandler(log_file, encoding='utf-8')
        file_handler.setLevel(level)
        
        # Console handler
        console_handler = logging.StreamHandler()
        console_handler.setLevel(logging.INFO)
        
        # Formatter
        formatter = logging.Formatter(
            '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
            datefmt='%Y-%m-%d %H:%M:%S'
        )
        
        file_handler.setFormatter(formatter)
        console_handler.setFormatter(formatter)
        
        logger.addHandler(file_handler)
        logger.addHandler(console_handler)
        
        return logger
    
    def log_upload_start(self, filename: str, file_size: int, client_ip: str = None):
        """Log upload start"""
        self.upload_logger.info(f"📤 UPLOAD START - File: {filename}, Size: {file_size} bytes, IP: {client_ip}")
    
    def log_upload_step(self, step: str, details: Dict[str, Any] = None):
        """Log upload processing step"""
        details_str = f" - {json.dumps(details)}" if details else ""
        self.upload_logger.info(f"🔄 UPLOAD STEP - {step}{details_str}")
    
    def log_upload_success(self, filename: str, pdf_name: str, chunks_created: int, 
                          training_triggered: bool, processing_time: float):
        """Log successful upload"""
        self.upload_logger.info(
            f"✅ UPLOAD SUCCESS - File: {filename}, PDF: {pdf_name}, "
            f"Chunks: {chunks_created}, Training: {training_triggered}, "
            f"Time: {processing_time:.2f}s"
        )
    
    def log_upload_error(self, filename: str, error: str, step: str = None):
        """Log upload error"""
        step_info = f" at step: {step}" if step else ""
        self.upload_logger.error(f"❌ UPLOAD ERROR - File: {filename}{step_info} - Error: {error}")
        self.error_logger.error(f"UPLOAD ERROR - {filename} - {step} - {error}")
    
    def log_answer_start(self, query: str, pdf_name: str, top_k: int, client_ip: str = None):
        """Log answer generation start"""
        self.answer_logger.info(
            f"🤖 ANSWER START - Query: '{query[:50]}...', PDF: {pdf_name}, "
            f"Top-K: {top_k}, IP: {client_ip}"
        )
    
    def log_answer_step(self, step: str, details: Dict[str, Any] = None):
        """Log answer processing step"""
        details_str = f" - {json.dumps(details)}" if details else ""
        self.answer_logger.info(f"🔄 ANSWER STEP - {step}{details_str}")
    
    def log_answer_success(self, query: str, pdf_name: str, answer_length: int, 
                          generation_time: float, cached: bool = False, access_count: int = 1):
        """Log successful answer generation"""
        cache_info = f", Cached: {cached}, Access Count: {access_count}" if cached else ""
        self.answer_logger.info(
            f"✅ ANSWER SUCCESS - Query: '{query[:50]}...', PDF: {pdf_name}, "
            f"Answer Length: {answer_length}, Time: {generation_time:.2f}s{cache_info}"
        )
        
        # Log performance metrics
        self.performance_logger.info(
            f"PERFORMANCE - Answer Generation - Time: {generation_time:.2f}s, "
            f"Cached: {cached}, Length: {answer_length}"
        )
    
    def log_answer_error(self, query: str, pdf_name: str, error: str, step: str = None):
        """Log answer generation error"""
        step_info = f" at step: {step}" if step else ""
        self.answer_logger.error(
            f"❌ ANSWER ERROR - Query: '{query[:50]}...', PDF: {pdf_name}{step_info} - Error: {error}"
        )
        self.error_logger.error(f"ANSWER ERROR - {pdf_name} - {step} - {error}")
    
    def log_training_start(self, pdf_name: str, chunks_count: int):
        """Log training start"""
        self.training_logger.info(f"🧠 TRAINING START - PDF: {pdf_name}, Chunks: {chunks_count}")
    
    def log_training_step(self, step: str, details: Dict[str, Any] = None):
        """Log training processing step"""
        details_str = f" - {json.dumps(details)}" if details else ""
        self.training_logger.info(f"🔄 TRAINING STEP - {step}{details_str}")
    
    def log_training_success(self, pdf_name: str, training_time: float, model_improved: bool = False):
        """Log successful training"""
        improvement_info = f", Model Improved: {model_improved}" if model_improved else ""
        self.training_logger.info(
            f"✅ TRAINING SUCCESS - PDF: {pdf_name}, Time: {training_time:.2f}s{improvement_info}"
        )
    
    def log_training_error(self, pdf_name: str, error: str, step: str = None):
        """Log training error"""
        step_info = f" at step: {step}" if step else ""
        self.training_logger.error(f"❌ TRAINING ERROR - PDF: {pdf_name}{step_info} - Error: {error}")
        self.error_logger.error(f"TRAINING ERROR - {pdf_name} - {step} - {error}")
    
    def log_cache_hit(self, query_hash: str, access_count: int, response_time: float):
        """Log cache hit"""
        self.cache_logger.info(
            f"⚡ CACHE HIT - Hash: {query_hash[:16]}..., Access Count: {access_count}, "
            f"Response Time: {response_time:.3f}s"
        )
    
    def log_cache_miss(self, query_hash: str, generation_time: float):
        """Log cache miss"""
        self.cache_logger.info(
            f"🔄 CACHE MISS - Hash: {query_hash[:16]}..., Generation Time: {generation_time:.2f}s"
        )
    
    def log_cache_store(self, query_hash: str, answer_length: int):
        """Log cache storage"""
        self.cache_logger.info(
            f"💾 CACHE STORE - Hash: {query_hash[:16]}..., Answer Length: {answer_length}"
        )
    
    def log_system_error(self, component: str, error: str, context: Dict[str, Any] = None):
        """Log system-level errors"""
        context_str = f" - Context: {json.dumps(context)}" if context else ""
        self.error_logger.error(f"SYSTEM ERROR - Component: {component} - Error: {error}{context_str}")
    
    def log_performance_metric(self, metric_name: str, value: float, unit: str = "s", context: Dict[str, Any] = None):
        """Log performance metrics"""
        context_str = f" - Context: {json.dumps(context)}" if context else ""
        self.performance_logger.info(f"METRIC - {metric_name}: {value:.3f}{unit}{context_str}")
    
    def log_endpoint_access(self, endpoint: str, method: str, status_code: int, 
                           response_time: float, client_ip: str = None):
        """Log endpoint access"""
        self.app_logger.info(
            f"🌐 ENDPOINT ACCESS - {method} {endpoint} - Status: {status_code}, "
            f"Time: {response_time:.3f}s, IP: {client_ip}"
        )

# Global logger instance
semantic_logger = SemanticQALogger()

def get_logger():
    """Get the global logger instance"""
    return semantic_logger
