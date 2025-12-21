#!/usr/bin/env python3
"""
Performance Analysis Script
Analyzes answer generation times for new questions
"""

import time
import requests
import json
from typing import Dict, List
import statistics

class PerformanceAnalyzer:
    """
    Performance analyzer for the semantic QA system
    """
    
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
        self.test_results = []
    
    def test_answer_generation_time(self, pdf_name: str, test_queries: List[str], 
                                  endpoint: str = "/answer", iterations: int = 3) -> Dict:
        """
        Test answer generation time for new questions
        
        Args:
            pdf_name: Name of the PDF to query
            test_queries: List of test queries
            endpoint: API endpoint to test (/answer or /answer/cached)
            iterations: Number of iterations per query
        
        Returns:
            Dict with performance metrics
        """
        print(f"\n🧪 Testing {endpoint} endpoint performance...")
        print(f"📄 PDF: {pdf_name}")
        print(f"🔍 Queries: {len(test_queries)}")
        print(f"🔄 Iterations per query: {iterations}")
        
        results = {
            "endpoint": endpoint,
            "pdf_name": pdf_name,
            "total_queries": len(test_queries),
            "iterations_per_query": iterations,
            "query_results": [],
            "summary": {}
        }
        
        for i, query in enumerate(test_queries):
            print(f"\n📝 Query {i+1}/{len(test_queries)}: '{query[:50]}...'")
            
            query_times = []
            cached_count = 0
            
            for iteration in range(iterations):
                try:
                    start_time = time.time()
                    
                    payload = {
                        "user_query": query,
                        "pdf_name": pdf_name,
                        "top_k": 10
                    }
                    
                    response = requests.post(
                        f"{self.base_url}{endpoint}",
                        json=payload,
                        headers={"Content-Type": "application/json"}
                    )
                    
                    end_time = time.time()
                    generation_time = end_time - start_time
                    
                    if response.status_code == 200:
                        result = response.json()
                        query_times.append(generation_time)
                        
                        # Check if cached (for CAG endpoint)
                        if endpoint == "/answer/cached" and result.get("cached", False):
                            cached_count += 1
                        
                        print(f"   Iteration {iteration+1}: {generation_time:.2f}s")
                    else:
                        print(f"   Iteration {iteration+1}: FAILED ({response.status_code})")
                        
                except Exception as e:
                    print(f"   Iteration {iteration+1}: ERROR - {e}")
                
                # Small delay between iterations
                time.sleep(1)
            
            # Calculate statistics for this query
            if query_times:
                query_result = {
                    "query": query,
                    "times": query_times,
                    "avg_time": statistics.mean(query_times),
                    "min_time": min(query_times),
                    "max_time": max(query_times),
                    "std_dev": statistics.stdev(query_times) if len(query_times) > 1 else 0,
                    "cached_count": cached_count,
                    "cache_hit_rate": cached_count / len(query_times) if query_times else 0
                }
                
                results["query_results"].append(query_result)
                
                print(f"   📊 Avg: {query_result['avg_time']:.2f}s")
                print(f"   📊 Min: {query_result['min_time']:.2f}s")
                print(f"   📊 Max: {query_result['max_time']:.2f}s")
                if endpoint == "/answer/cached":
                    print(f"   💾 Cache hits: {cached_count}/{iterations}")
        
        # Calculate overall summary
        all_times = [qr["times"] for qr in results["query_results"]]
        all_times_flat = [time for times in all_times for time in times]
        
        if all_times_flat:
            results["summary"] = {
                "total_tests": len(all_times_flat),
                "avg_generation_time": statistics.mean(all_times_flat),
                "min_generation_time": min(all_times_flat),
                "max_generation_time": max(all_times_flat),
                "median_generation_time": statistics.median(all_times_flat),
                "std_deviation": statistics.stdev(all_times_flat) if len(all_times_flat) > 1 else 0,
                "total_cached": sum(qr["cached_count"] for qr in results["query_results"]),
                "overall_cache_hit_rate": sum(qr["cached_count"] for qr in results["query_results"]) / len(all_times_flat) if all_times_flat else 0
            }
        
        return results
    
    def compare_endpoints(self, pdf_name: str, test_queries: List[str]) -> Dict:
        """
        Compare performance between /answer and /answer/cached endpoints
        """
        print("\n🔬 Comparing endpoint performance...")
        
        # Test regular endpoint
        regular_results = self.test_answer_generation_time(
            pdf_name, test_queries, "/answer", iterations=2
        )
        
        # Test cached endpoint
        cached_results = self.test_answer_generation_time(
            pdf_name, test_queries, "/answer/cached", iterations=2
        )
        
        # Compare results
        comparison = {
            "regular_endpoint": regular_results,
            "cached_endpoint": cached_results,
            "performance_improvement": {}
        }
        
        if regular_results["summary"] and cached_results["summary"]:
            regular_avg = regular_results["summary"]["avg_generation_time"]
            cached_avg = cached_results["summary"]["avg_generation_time"]
            
            improvement = ((regular_avg - cached_avg) / regular_avg) * 100
            
            comparison["performance_improvement"] = {
                "regular_avg_time": regular_avg,
                "cached_avg_time": cached_avg,
                "improvement_percentage": improvement,
                "speedup_factor": regular_avg / cached_avg if cached_avg > 0 else 0,
                "cache_hit_rate": cached_results["summary"]["overall_cache_hit_rate"]
            }
        
        return comparison
    
    def analyze_new_question_performance(self, pdf_name: str) -> Dict:
        """
        Analyze performance specifically for new questions (not in cache)
        """
        print("\n🆕 Analyzing NEW question performance...")
        
        # Create unique queries that won't be in cache
        import random
        import string
        
        new_queries = []
        for i in range(5):
            # Generate unique queries with random elements
            random_suffix = ''.join(random.choices(string.ascii_lowercase, k=5))
            query = f"What are the unique aspects of psychological research methodology {random_suffix}?"
            new_queries.append(query)
        
        # Test with cached endpoint (first time = cache miss)
        results = self.test_answer_generation_time(
            pdf_name, new_queries, "/answer/cached", iterations=1
        )
        
        # Analyze cache miss performance
        cache_miss_times = []
        for qr in results["query_results"]:
            if qr["cache_hit_rate"] == 0:  # All cache misses
                cache_miss_times.extend(qr["times"])
        
        analysis = {
            "new_questions_tested": len(new_queries),
            "cache_miss_times": cache_miss_times,
            "avg_cache_miss_time": statistics.mean(cache_miss_times) if cache_miss_times else 0,
            "min_cache_miss_time": min(cache_miss_times) if cache_miss_times else 0,
            "max_cache_miss_time": max(cache_miss_times) if cache_miss_times else 0,
            "performance_category": self._categorize_performance(cache_miss_times)
        }
        
        return analysis
    
    def _categorize_performance(self, times: List[float]) -> str:
        """Categorize performance based on generation times"""
        if not times:
            return "No data"
        
        avg_time = statistics.mean(times)
        
        if avg_time < 5:
            return "Excellent (< 5s)"
        elif avg_time < 15:
            return "Good (5-15s)"
        elif avg_time < 30:
            return "Acceptable (15-30s)"
        else:
            return "Slow (> 30s)"
    
    def generate_report(self, results: Dict) -> str:
        """Generate a comprehensive performance report"""
        report = []
        report.append("📊 PERFORMANCE ANALYSIS REPORT")
        report.append("=" * 50)
        
        if "regular_endpoint" in results:
            # Comparison report
            reg = results["regular_endpoint"]["summary"]
            cached = results["cached_endpoint"]["summary"]
            improvement = results["performance_improvement"]
            
            report.append(f"\n🔍 ENDPOINT COMPARISON")
            report.append(f"Regular Endpoint:")
            report.append(f"  Average Time: {reg['avg_generation_time']:.2f}s")
            report.append(f"  Min Time: {reg['min_generation_time']:.2f}s")
            report.append(f"  Max Time: {reg['max_generation_time']:.2f}s")
            
            report.append(f"\nCached Endpoint:")
            report.append(f"  Average Time: {cached['avg_generation_time']:.2f}s")
            report.append(f"  Min Time: {cached['min_generation_time']:.2f}s")
            report.append(f"  Max Time: {cached['max_generation_time']:.2f}s")
            report.append(f"  Cache Hit Rate: {improvement['cache_hit_rate']:.1%}")
            
            report.append(f"\n🚀 PERFORMANCE IMPROVEMENT:")
            report.append(f"  Speedup Factor: {improvement['speedup_factor']:.1f}x")
            report.append(f"  Improvement: {improvement['improvement_percentage']:.1f}%")
        
        if "new_questions_tested" in results:
            # New question analysis
            report.append(f"\n🆕 NEW QUESTION PERFORMANCE:")
            report.append(f"  Questions Tested: {results['new_questions_tested']}")
            report.append(f"  Average Time: {results['avg_cache_miss_time']:.2f}s")
            report.append(f"  Min Time: {results['min_cache_miss_time']:.2f}s")
            report.append(f"  Max Time: {results['max_cache_miss_time']:.2f}s")
            report.append(f"  Performance Category: {results['performance_category']}")
        
        return "\n".join(report)

def run_comprehensive_performance_test():
    """Run comprehensive performance testing"""
    analyzer = PerformanceAnalyzer()
    
    # Test queries
    test_queries = [
        "What is psychology?",
        "How does cognitive behavioral therapy work?",
        "What are the main research methods in psychology?",
        "Can you explain behavioral conditioning?",
        "What is the difference between classical and operant conditioning?"
    ]
    
    # Test PDF name (you'll need to upload a PDF first)
    pdf_name = "test_course"  # Update this with your actual PDF name
    
    print("🚀 Starting Comprehensive Performance Analysis")
    print("=" * 60)
    
    # Test 1: Compare endpoints
    comparison_results = analyzer.compare_endpoints(pdf_name, test_queries)
    
    # Test 2: Analyze new question performance
    new_question_results = analyzer.analyze_new_question_performance(pdf_name)
    
    # Generate report
    report = analyzer.generate_report({
        **comparison_results,
        **new_question_results
    })
    
    print("\n" + report)
    
    return {
        "comparison": comparison_results,
        "new_questions": new_question_results,
        "report": report
    }

if __name__ == "__main__":
    try:
        results = run_comprehensive_performance_test()
        
        # Save results to file
        with open("performance_results.json", "w") as f:
            json.dump(results, f, indent=2)
        
        print("\n💾 Results saved to performance_results.json")
        
    except Exception as e:
        print(f"\n❌ Performance test failed: {e}")
        import traceback
        traceback.print_exc()
