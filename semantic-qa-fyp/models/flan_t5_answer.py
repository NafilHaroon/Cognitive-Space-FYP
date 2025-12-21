import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from transformers import T5ForConditionalGeneration, T5Tokenizer
import re
# No import of query_pdf_chunks; matched_chunks will be provided from FAISS retrieval

# Load FLAN-T5 model (use large model for better results)
model_name = "google/flan-t5-large"  # 770M parameters - quality over speed
tokenizer = T5Tokenizer.from_pretrained(model_name)
model = T5ForConditionalGeneration.from_pretrained(model_name)

def detect_question_type(user_query):
    """Detect the type of question to generate appropriate prompt - fully dynamic"""
    query_lower = user_query.lower()
    
    # Generic question type patterns - works for any domain
    question_types = {
        'comparison': ['difference', 'compare', 'contrast', 'versus', 'vs', 'between', 'distinguish', 'similar', 'different', 'differ'],
        'definition': ['what is', 'define', 'definition', 'meaning', 'explain what'],
        'process': ['how does', 'how do', 'process', 'mechanism', 'work', 'function', 'steps', 'procedure'],
        'cause_effect': ['why', 'cause', 'effect', 'result', 'consequence', 'because', 'leads to'],
        'example': ['example', 'instance', 'case', 'illustrate', 'demonstrate', 'show me'],
        'analysis': ['analyze', 'analysis', 'examine', 'evaluate', 'assess', 'discuss'],
        'general': []  # Default fallback
    }
    
    # Score each question type with weighted scoring for better accuracy
    scores = {}
    for q_type, keywords in question_types.items():
        if keywords:  # Skip general
            score = sum(1 for keyword in keywords if keyword in query_lower)
            if score > 0:
                # Give higher weight to comparison keywords
                if q_type == 'comparison':
                    score = score * 2  # Double weight for comparison
                scores[q_type] = score
    
    # Prioritize comparison over process when both are detected
    if 'comparison' in scores and 'process' in scores:
        return 'comparison'  # Always prefer comparison when detected
    
    # Return the highest scoring type, or 'general' if no specific type detected
    if scores:
        return max(scores, key=scores.get)
    else:
        return 'general'

def generate_dynamic_prompt(user_query, matched_chunks, question_type):
    """Generate a dynamic prompt based on question type - fully domain-agnostic"""
    
    # Create context from matched chunks
    context = "\n".join([chunk["content"] for chunk in matched_chunks])
    
    # Base prompt structure - forces context usage
    base_prompt = f"Context: {context}\n\nQuestion: {user_query}\n\nAnswer:"
    
    # ULTRA-CONCISE, QUESTION-SPECIFIC prompts - direct answers only
    prompt_templates = {
        'comparison': f"""Differences:""",
        'definition': f"""Definition:""",
        'process': f"""Process:""",
        'cause_effect': f"""Cause & Effect:""",
        'example': f"""Examples:""",
        'analysis': f"""Analysis:""",
        'general': f"""Answer:"""
    }
    
    # Return the appropriate prompt template with base context
    return f"{prompt_templates.get(question_type, prompt_templates['general'])}\n\n{base_prompt}"

def validate_answer_relevance(answer: str, user_query: str, context: str) -> bool:
    """Validate that the answer is relevant to the question and uses context"""
    answer_lower = answer.lower()
    query_lower = user_query.lower()
    context_lower = context.lower()
    
    # Check if answer contains key terms from the question
    query_words = set(query_lower.split())
    answer_words = set(answer_lower.split())
    query_overlap = len(query_words.intersection(answer_words)) / len(query_words) if query_words else 0
    
    # Check if answer uses context information
    context_words = set(context_lower.split())
    context_overlap = len(context_words.intersection(answer_words)) / len(context_words) if context_words else 0
    
    # Require at least 30% overlap with question and 20% with context
    is_relevant = query_overlap >= 0.3 and context_overlap >= 0.2
    
    if not is_relevant:
        print(f"⚠️ Answer validation failed:")
        print(f"   📝 Question overlap: {query_overlap:.2f}")
        print(f"   📝 Context overlap: {context_overlap:.2f}")
        print(f"   📝 Answer: {answer[:100]}...")
    
    return is_relevant

def get_generation_params(question_type, max_output_tokens):
    """Get optimized generation parameters based on question type - simplified for concise answers"""
    
    # ULTRA-AGGRESSIVE speed optimization - maximum speed and conciseness
    base_params = {
        'max_length': min(max_output_tokens, 120),  # Ultra-short for maximum speed
        'do_sample': True,
        'early_stopping': True,
        'pad_token_id': tokenizer.eos_token_id
    }
    
    # ULTRA-AGGRESSIVE speed-optimized parameters - maximum speed and conciseness
    type_params = {
        'comparison': {
            'num_beams': 1,  # Single beam for speed
            'top_p': 0.7,    # Further reduced for faster generation
            'temperature': 0.4,  # Lower for more focused, faster answers
            'repetition_penalty': 1.3,
            'length_penalty': 0.3,  # Much shorter answers
            'min_length': 25,  # Ultra-concise minimum
            'no_repeat_ngram_size': 4
        },
        'definition': {
            'num_beams': 1,
            'top_p': 0.7,
            'temperature': 0.4,
            'repetition_penalty': 1.3,
            'length_penalty': 0.3,
            'min_length': 20,
            'no_repeat_ngram_size': 4
        },
        'process': {
            'num_beams': 1,
            'top_p': 0.7,
            'temperature': 0.4,
            'repetition_penalty': 1.3,
            'length_penalty': 0.3,
            'min_length': 35,
            'no_repeat_ngram_size': 4
        },
        'cause_effect': {
            'num_beams': 1,
            'top_p': 0.7,
            'temperature': 0.4,
            'repetition_penalty': 1.3,
            'length_penalty': 0.3,
            'min_length': 35,
            'no_repeat_ngram_size': 4
        },
        'example': {
            'num_beams': 1,
            'top_p': 0.7,
            'temperature': 0.4,
            'repetition_penalty': 1.3,
            'length_penalty': 0.3,
            'min_length': 25,
            'no_repeat_ngram_size': 4
        },
        'analysis': {
            'num_beams': 1,
            'top_p': 0.7,
            'temperature': 0.4,
            'repetition_penalty': 1.3,
            'length_penalty': 0.3,
            'min_length': 40,
            'no_repeat_ngram_size': 4
        },
        'general': {
            'num_beams': 1,
            'top_p': 0.7,
            'temperature': 0.4,
            'repetition_penalty': 1.3,
            'length_penalty': 0.3,
            'min_length': 25,
            'no_repeat_ngram_size': 4
        }
    }
    
    # Merge base and type-specific parameters
    params = {**base_params, **type_params.get(question_type, type_params['general'])}
    
    print(f"⚙️ Generation Parameters: beams={params['num_beams']}, temp={params['temperature']}, min_len={params['min_length']}")
    
    return params

def generate_answer(user_query, matched_chunks, max_input_tokens=2048, max_output_tokens=1000):
    """
    Generate a detailed answer using FLAN-T5 based on matched chunks with dynamic prompt generation.
    Args:
        user_query (str): Original user query/question.
        matched_chunks (list): List of matched chunks of text from the PDF.
        max_input_tokens (int): Maximum tokens for the input prompt.
        max_output_tokens (int): Maximum tokens for the output answer.
    Returns:
        str: The detailed answer generated by FLAN-T5.
    """
    # Detect question type for dynamic prompt generation
    question_type = detect_question_type(user_query)
    
    # Generate dynamic prompt based on question type
    prompt = generate_dynamic_prompt(user_query, matched_chunks, question_type)
    
    # Log the question type for debugging
    print(f"🎯 Question Type Detected: {question_type}")
    print(f"📝 Using {question_type} prompt template")
    
    # Tokenize the prompt
    input_ids = tokenizer.encode(prompt, return_tensors="pt", truncation=True, max_length=max_input_tokens)
    
    # Dynamic generation parameters based on question type
    generation_params = get_generation_params(question_type, max_output_tokens)
    
    output_ids = model.generate(
        input_ids,
        **generation_params
    )
    
    # Decode and return the final answer
    answer = tokenizer.decode(output_ids[0], skip_special_tokens=True)
    return answer

# Test in terminal mode
if __name__ == "__main__":
    print("\n🧠 Psychology Expert Chatbot - Terminal Mode")
    pdf_name = "ABNORMAL_PSYCHOLOGY_AND_MENTAL_DISORDERS"
    from src.faiss_store import query_faiss
    while True:
        user_query = input("\nAsk a question (or type 'exit'): ").strip()
        if user_query.lower() in ["exit", "quit"]:
            print("👋 Exiting...")
            break
        print("\n🔎 Retrieving chunks and generating detailed answer...")
        chunks = query_faiss(pdf_name, user_query, top_k=15)  # Increased top_k for more context
        final_answer = generate_answer(user_query, chunks)
        print("\n📚 Top Context Chunks Used:")
        for i, chunk in enumerate(chunks):
            print(f"\n{i+1}. [{chunk['heading']}]\n{chunk['content'][:300]}...")
        print("\n🧠 Detailed Answer:\n")
        print(final_answer)
