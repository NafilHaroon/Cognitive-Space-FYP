#!/usr/bin/env python3
"""
Cache-Augmented Generation System for Semantic QA
Combines the power of RAG with intelligent caching for faster responses
"""

import os
import json
import hashlib
import time
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
import sqlite3
from pathlib import Path
import logging

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class CacheAugmentedGenerator:
    """
    Cache-Augmented Generation System for Semantic QA
    Combines the power of RAG with intelligent caching for faster responses
    """
    
    def __init__(self, cache_db_path="cache/cag_cache.db", cache_ttl_hours=24):
        # Cache configuration
        self.cache_db_path = cache_db_path
        self.cache_ttl_hours = cache_ttl_hours
        
        # Initialize cache database
        self._init_cache_db()
        
        print(f"🧠 Cache-Augmented Generator initialized")
        print(f"📦 Cache TTL: {cache_ttl_hours} hours")
        print(f"💾 Cache DB: {cache_db_path}")
    
    def _init_cache_db(self):
        """Initialize SQLite database for caching"""
        os.makedirs(os.path.dirname(self.cache_db_path), exist_ok=True)
        
        conn = sqlite3.connect(self.cache_db_path)
        cursor = conn.cursor()
        
        # Create cache table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS answer_cache (
                query_hash TEXT PRIMARY KEY,
                pdf_name TEXT NOT NULL,
                user_query TEXT NOT NULL,
                chunk_signatures TEXT NOT NULL,
                generated_answer TEXT NOT NULL,
                generation_time REAL NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                access_count INTEGER DEFAULT 1,
                last_accessed TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create index for faster lookups
        cursor.execute('''
            CREATE INDEX IF NOT EXISTS idx_pdf_name ON answer_cache(pdf_name)
        ''')
        
        cursor.execute('''
            CREATE INDEX IF NOT EXISTS idx_created_at ON answer_cache(created_at)
        ''')
        
        conn.commit()
        conn.close()
    
    def _generate_query_hash(self, user_query: str, pdf_name: str, chunk_signatures: List[str]) -> str:
        """Generate unique hash for query + context combination"""
        # Normalize query for consistent hashing
        normalized_query = user_query.lower().strip()
        
        # Create signature from query + PDF + chunks
        signature_data = f"{normalized_query}|{pdf_name}|{'|'.join(sorted(chunk_signatures))}"
        
        return hashlib.sha256(signature_data.encode()).hexdigest()
    
    def _generate_chunk_signatures(self, matched_chunks: List[Dict]) -> List[str]:
        """Generate signatures for chunks to detect content changes"""
        signatures = []
        for chunk in matched_chunks:
            # Create signature from chunk content + heading
            chunk_data = f"{chunk.get('heading', '')}|{chunk.get('content', '')}"
            signature = hashlib.md5(chunk_data.encode()).hexdigest()
            signatures.append(signature)
        return signatures
    
    def _check_cache(self, query_hash: str) -> Optional[Dict]:
        """Check if answer exists in cache and is still valid"""
        conn = sqlite3.connect(self.cache_db_path)
        cursor = conn.cursor()
        
        # Check cache with TTL
        ttl_threshold = datetime.now() - timedelta(hours=self.cache_ttl_hours)
        
        cursor.execute('''
            SELECT generated_answer, generation_time, access_count
            FROM answer_cache 
            WHERE query_hash = ? AND created_at > ?
        ''', (query_hash, ttl_threshold))
        
        result = cursor.fetchone()
        
        if result:
            # Update access count and last accessed time
            cursor.execute('''
                UPDATE answer_cache 
                SET access_count = access_count + 1, 
                    last_accessed = CURRENT_TIMESTAMP
                WHERE query_hash = ?
            ''', (query_hash,))
            conn.commit()
            
            conn.close()
            return {
                'answer': result[0],
                'generation_time': result[1],
                'access_count': result[2],
                'cached': True
            }
        
        conn.close()
        return None
    
    def _check_cache_semantic(self, user_query: str, pdf_name: str) -> Optional[Dict]:
        """Check cache for semantically similar queries"""
        try:
            conn = sqlite3.connect(self.cache_db_path)
            cursor = conn.cursor()
            
            # Get all cached queries for this PDF
            cursor.execute('''
                SELECT query_hash, user_query, generated_answer, generation_time, created_at
                FROM answer_cache 
                WHERE pdf_name = ? AND created_at > ?
                ORDER BY created_at DESC
            ''', (pdf_name, datetime.now() - timedelta(hours=self.cache_ttl_hours)))
            
            cached_results = cursor.fetchall()
            conn.close()
            
            if not cached_results:
                return None
            
            # Simple semantic similarity check using keyword overlap
            query_words = set(user_query.lower().split())
            best_match = None
            best_score = 0
            
            for result in cached_results:
                cached_query = result[1]
                cached_words = set(cached_query.lower().split())
                
                # Calculate word overlap score
                overlap = len(query_words.intersection(cached_words))
                total_words = len(query_words.union(cached_words))
                similarity_score = overlap / total_words if total_words > 0 else 0
                
                # Require at least 60% similarity for cache hit
                if similarity_score >= 0.6 and similarity_score > best_score:
                    best_score = similarity_score
                    best_match = {
                        'query_hash': result[0],
                        'user_query': result[1],
                        'generated_answer': result[2],
                        'generation_time': result[3],
                        'created_at': result[4],
                        'similarity_score': similarity_score
                    }
            
            if best_match:
                print(f"🎯 Cache HIT (semantic similarity: {best_match['similarity_score']:.2f})")
                print(f"   📝 Original: {best_match['user_query'][:50]}...")
                print(f"   📝 Current:  {user_query[:50]}...")
                return best_match
            
            return None
            
        except Exception as e:
            print(f"⚠️ Error checking semantic cache: {e}")
            return None
    
    def _store_in_cache(self, query_hash: str, pdf_name: str, user_query: str, 
                       chunk_signatures: List[str], answer: str, generation_time: float):
        """Store generated answer in cache"""
        conn = sqlite3.connect(self.cache_db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT OR REPLACE INTO answer_cache 
            (query_hash, pdf_name, user_query, chunk_signatures, generated_answer, generation_time)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (query_hash, pdf_name, user_query, json.dumps(chunk_signatures), answer, generation_time))
        
        conn.commit()
        conn.close()
    
    def _cleanup_old_cache(self):
        """Remove expired cache entries"""
        conn = sqlite3.connect(self.cache_db_path)
        cursor = conn.cursor()
        
        ttl_threshold = datetime.now() - timedelta(hours=self.cache_ttl_hours)
        
        cursor.execute('DELETE FROM answer_cache WHERE created_at < ?', (ttl_threshold,))
        deleted_count = cursor.rowcount
        
        conn.commit()
        conn.close()
        
        if deleted_count > 0:
            print(f"🧹 Cleaned up {deleted_count} expired cache entries")
    
    def generate_answer_cached(self, user_query: str, matched_chunks: List[Dict], 
                             pdf_name: str, max_input_tokens: int = 2048, 
                             max_output_tokens: int = 1200) -> Dict:
        """
        Generate answer with intelligent caching
        
        Returns:
            Dict with keys: answer, cached, generation_time, access_count, cache_hit_rate
        """
        start_time = time.time()
        
        # Generate chunk signatures for cache key
        chunk_signatures = self._generate_chunk_signatures(matched_chunks)
        query_hash = self._generate_query_hash(user_query, pdf_name, chunk_signatures)
        
        # Check cache first - try semantic similarity
        cache_result = self._check_cache_semantic(user_query, pdf_name)
        
        if not cache_result:
            # Fallback to exact hash match
            cache_result = self._check_cache(query_hash)
        
        if cache_result:
            # Cache hit! Return cached answer
            total_time = time.time() - start_time
            
            print(f"⚡ Cache HIT! Answer retrieved in {total_time:.2f}s")
            
            # Handle both semantic and exact cache hits
            access_count = cache_result.get('access_count', 1)
            if 'similarity_score' in cache_result:
                print(f"📊 Semantic cache hit (similarity: {cache_result['similarity_score']:.2f})")
            else:
                print(f"📊 Cache stats: Accessed {access_count} times")
            
            return {
                'answer': cache_result['generated_answer'] if 'generated_answer' in cache_result else cache_result['answer'],
                'cached': True,
                'generation_time': cache_result['generation_time'],
                'total_time': total_time,
                'access_count': access_count,
                'cache_hit_rate': 'N/A'  # Will be calculated at system level
            }
        
        # Cache miss - generate new answer
        print(f"🔄 Cache MISS - Generating new answer...")
        
        generation_start = time.time()
        
        # Import the zero-impact fine-tuned answer generator
        from models.zero_impact_finetuned_answer import zero_impact_generator
        answer = zero_impact_generator.generate_answer(user_query, matched_chunks, max_input_tokens, max_output_tokens)
        
        generation_time = time.time() - generation_start
        
        # Store in cache for future use
        self._store_in_cache(query_hash, pdf_name, user_query, chunk_signatures, answer, generation_time)
        
        total_time = time.time() - start_time
        
        print(f"✅ New answer generated in {generation_time:.2f}s (total: {total_time:.2f}s)")
        print(f"💾 Answer cached for future queries")
        
        # Periodic cleanup
        if time.time() % 3600 < 1:  # Cleanup every hour
            self._cleanup_old_cache()
        
        return {
            'answer': answer,
            'cached': False,
            'generation_time': generation_time,
            'total_time': total_time,
            'access_count': 1,
            'cache_hit_rate': 'N/A'
        }
    
    def get_cache_stats(self) -> Dict:
        """Get comprehensive cache statistics"""
        conn = sqlite3.connect(self.cache_db_path)
        cursor = conn.cursor()
        
        # Total entries
        cursor.execute('SELECT COUNT(*) FROM answer_cache')
        total_entries = cursor.fetchone()[0]
        
        # Total access count
        cursor.execute('SELECT SUM(access_count) FROM answer_cache')
        total_accesses = cursor.fetchone()[0] or 0
        
        # Average generation time
        cursor.execute('SELECT AVG(generation_time) FROM answer_cache')
        avg_generation_time = cursor.fetchone()[0] or 0
        
        # Most accessed entries
        cursor.execute('''
            SELECT user_query, access_count, pdf_name 
            FROM answer_cache 
            ORDER BY access_count DESC 
            LIMIT 5
        ''')
        top_queries = cursor.fetchall()
        
        conn.close()
        
        return {
            'total_cached_answers': total_entries,
            'total_cache_accesses': total_accesses,
            'average_generation_time': round(avg_generation_time, 2),
            'top_queries': [
                {'query': q[0][:100], 'access_count': q[1], 'pdf': q[2]} 
                for q in top_queries
            ]
        }

# Global instance for the application
cag_generator = CacheAugmentedGenerator()

def generate_answer_cached(user_query: str, matched_chunks: List[Dict], pdf_name: str, 
                          max_input_tokens: int = 2048, max_output_tokens: int = 1200) -> Dict:
    """
    Public function for cached answer generation
    Maintains compatibility with existing code
    """
    return cag_generator.generate_answer_cached(
        user_query, matched_chunks, pdf_name, max_input_tokens, max_output_tokens
    )

def get_cache_statistics() -> Dict:
    """Get cache statistics for monitoring"""
    return cag_generator.get_cache_stats()
