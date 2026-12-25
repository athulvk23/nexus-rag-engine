import math
import re
from typing import List, Dict, Set, Tuple
from collections import Counter

class BM25Index:
    DEFAULT_STOPWORDS: Set[str] = {
        "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "aren't",
        "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but", "by", "can't",
        "cannot", "could", "couldn't", "did", "didn't", "do", "does", "doesn't", "doing", "don't", "down",
        "during", "each", "few", "for", "from", "further", "had", "hadn't", "has", "hasn't", "have", "haven't",
        "having", "he", "he'd", "he'll", "he's", "her", "here", "here's", "hers", "herself", "him", "himself",
        "his", "how", "how's", "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is", "isn't", "it",
        "it's", "its", "itself", "let's", "me", "more", "most", "mustn't", "my", "myself", "no", "nor", "not",
        "of", "off", "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves", "out", "over",
        "own", "same", "shan't", "she", "she'd", "she'll", "she's", "should", "shouldn't", "so", "some", "such",
        "than", "that", "that's", "the", "their", "theirs", "them", "themselves", "then", "there", "there's",
        "these", "they", "they'd", "they'll", "they're", "they've", "this", "those", "through", "to", "too",
        "under", "until", "up", "very", "was", "wasn't", "we", "we'd", "we'll", "we're", "we've", "were",
        "weren't", "what", "what's", "when", "when's", "where", "where's", "which", "while", "who", "who's",
        "whom", "why", "why's", "with", "won't", "would", "wouldn't", "you", "you'd", "you'll", "you're", "you've",
        "your", "yours", "yourself", "yourselves"
    }

    def __init__(self, k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b
        self.corpus_size = 0
        self.avg_doc_len = 0.0
        self.doc_lens: List[int] = []
        self.doc_term_freqs: List[Dict[str, int]] = []
        self.doc_ids: List[str] = []
        self.idf: Dict[str, float] = {}

    def tokenize(self, text: str) -> List[str]:
        tokens = re.findall(r'\b[a-zA-Z0-9_\-\.]{2,}\b', text.lower())
        return [t for t in tokens if t not in self.DEFAULT_STOPWORDS]

    def fit(self, doc_ids: List[str], documents: List[str]):
        self.corpus_size = len(documents)
        self.doc_ids = list(doc_ids)
        self.doc_lens = []
        self.doc_term_freqs = []
        df: Dict[str, int] = Counter()

        total_len = 0
        for doc in documents:
            tokens = self.tokenize(doc)
            doc_len = len(tokens)
            self.doc_lens.append(doc_len)
            total_len += doc_len
            
            tf = Counter(tokens)
            self.doc_term_freqs.append(dict(tf))
            for word in tf.keys():
                df[word] += 1

        self.avg_doc_len = (total_len / self.corpus_size) if self.corpus_size > 0 else 0.0

        # Compute Robertson/Lucene IDF
        self.idf = {}
        for word, freq in df.items():
            # ln((N - n + 0.5) / (n + 0.5) + 1.0)
            self.idf[word] = math.log(((self.corpus_size - freq + 0.5) / (freq + 0.5)) + 1.0)

    def score(self, query: str) -> List[Tuple[str, float]]:
        if not self.corpus_size:
            return []

        query_tokens = self.tokenize(query)
        if not query_tokens:
            return [(d_id, 0.0) for d_id in self.doc_ids]

        scores = [0.0] * self.corpus_size

        for token in query_tokens:
            if token not in self.idf:
                continue
            token_idf = self.idf[token]

            for i in range(self.corpus_size):
                tf = self.doc_term_freqs[i].get(token, 0)
                if tf == 0:
                    continue
                doc_len = self.doc_lens[i]
                numerator = tf * (self.k1 + 1.0)
                denominator = tf + self.k1 * (1.0 - self.b + self.b * (doc_len / (self.avg_doc_len + 1e-9)))
                scores[i] += token_idf * (numerator / denominator)

        # Normalize BM25 scores to [0, 1] range for harmonious rank fusion
        max_score = max(scores) if scores else 0.0
        normalized = []
        for i in range(self.corpus_size):
            norm_s = (scores[i] / max_score) if max_score > 0 else 0.0
            normalized.append((self.doc_ids[i], norm_s))

        normalized.sort(key=lambda x: x[1], reverse=True)
        return normalized
