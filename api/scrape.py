links = [
    "https://distill.pub/2017/momentum/",
    "https://distill.pub/2016/misread-tsne/",
    "https://distill.pub/2019/activation-atlas/",
    "https://distill.pub/2018/building-blocks/",
    "https://distill.pub/2020/grand-tour/",
    "https://machinelearningmastery.com/what-is-machine-learning/",
    "https://machinelearningmastery.com/types-of-machine-learning/",
    "https://towardsdatascience.com/machine-learning-basics-2c8b9d4c2e7",
    "https://sebastianruder.com/optimizing-gradient-descent/",
    "https://sebastianruder.com/word-embeddings-1/",
    "https://sebastianruder.com/deep-learning-nlp-best-practices/",
    "https://towardsdatascience.com/understanding-gradient-descent-7c9b4e4c5d2",
    "https://towardsdatascience.com/bias-variance-tradeoff-illustrated",
    "https://towardsdatascience.com/overfitting-and-underfitting",
    "https://analyticsvidhya.com/blog/2021/03/introduction-to-random-forest/",
    "https://analyticsvidhya.com/blog/2021/04/introduction-to-svm/",
    "https://machinelearningmastery.com/overfitting-and-underfitting-with-machine-learning-algorithms/",
    "https://machinelearningmastery.com/a-tour-of-machine-learning-algorithms/",
    "https://jalammar.github.io/illustrated-neural-networks/",
    "https://jalammar.github.io/visualizing-neural-machine-translation-mechanics-of-seq2seq-models-with-attention/",
    "https://jalammar.github.io/illustrated-transformer/",
    "https://jalammar.github.io/gpt2/",
    "https://jalammar.github.io/bert/",
    "https://towardsdatascience.com/what-is-backpropagation",
    "https://towardsdatascience.com/convolutional-neural-networks-explained",
    "https://towardsdatascience.com/recurrent-neural-networks",
    "https://distill.pub/2017/feature-visualization/",
    "https://distill.pub/2018/differentiable-programming/",
    "https://jalammar.github.io/a-visual-guide-to-using-bert-for-the-first-time/",
    "https://jalammar.github.io/the-transformer-family/",
    "https://towardsdatascience.com/nlp-for-beginners",
    "https://towardsdatascience.com/tokenization-in-nlp",
    "https://towardsdatascience.com/word2vec-explained",
    "https://towardsdatascience.com/attention-mechanism",
    "https://ai.google/responsibility/principles/",
    "https://openai.com/blog/ai-and-compute/",
    "https://deepmind.com/blog/article/ethical-and-social-risks-of-harm-from-language-models",
    "https://towardsdatascience.com/ai-ethics-explained",
]

import json
import string

import requests
import trafilatura

characters = string.ascii_letters + string.digits


def scrape_link(url: str):
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        html = response.text
        text = trafilatura.extract(html)
        metadata = trafilatura.extract_metadata(html)
        return {"title": metadata.title, "url": url, "text": text}
    except requests.ConnectionError as e:
        print(f"Error scraping {link}: {e}")
        return None


if __name__ == "__main__":
    json_data = []

    for i, link in enumerate(links):
        print(f"Scraping {link}...")
        page = scrape_link(link)
        if page:
            json_data.append(page)
    with open("scraped_data.json", "w", encoding="utf-8") as f:
        json.dump(json_data, f, indent=2, ensure_ascii=False)
