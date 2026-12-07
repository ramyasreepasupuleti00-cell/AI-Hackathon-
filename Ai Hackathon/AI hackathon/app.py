"""Flask backend for the AI Hackathon Assistant demo."""

from __future__ import annotations

import math
import re
from collections import Counter
from datetime import date
from typing import Any

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

HACKATHONS: list[dict[str, Any]] = [
    {
        "id": "climate-action-lab",
        "name": "Climate Action Lab",
        "organizer": "Open Innovation Network",
        "category": "Climate",
        "format": "Online",
        "deadline": "2027-01-18",
        "start": "2027-01-23",
        "eligibility": "Students and early-career developers",
        "prize": "$8,000 in awards",
        "description": "Build practical tools for local climate resilience and a more sustainable future.",
        "tags": ["climate", "sustainability", "web", "data", "beginner-friendly"],
        "level": "All levels",
    },
    {
        "id": "build-for-good",
        "name": "Build for Good",
        "organizer": "Civic Makers",
        "category": "Social impact",
        "format": "Online",
        "deadline": "2027-01-25",
        "start": "2027-02-05",
        "eligibility": "Open to all; teams of 1–5",
        "prize": "Mentorship + $5,000",
        "description": "Make a useful digital experience that helps people access essential services.",
        "tags": ["social impact", "accessibility", "web", "mobile", "beginner-friendly"],
        "level": "All levels",
    },
    {
        "id": "healthtech-sprint",
        "name": "HealthTech Sprint",
        "organizer": "Future Health Collective",
        "category": "Health",
        "format": "Hybrid",
        "deadline": "2027-02-02",
        "start": "2027-02-12",
        "eligibility": "Students, researchers, and professionals",
        "prize": "$12,000 in awards",
        "description": "Prototype inclusive, privacy-conscious ideas for healthier communities.",
        "tags": ["health", "AI", "data", "mobile", "wellness"],
        "level": "Intermediate",
    },
    {
        "id": "ai-for-everyone",
        "name": "AI for Everyone",
        "organizer": "Community AI Guild",
        "category": "AI / ML",
        "format": "Online",
        "deadline": "2027-02-09",
        "start": "2027-02-20",
        "eligibility": "Open to all; no machine-learning experience required",
        "prize": "Cloud credits + $6,000",
        "description": "Explore responsible, human-centered uses of artificial intelligence.",
        "tags": ["AI", "machine learning", "Python", "NLP", "beginner-friendly"],
        "level": "Beginner friendly",
    },
    {
        "id": "fintech-next",
        "name": "FinTech Next",
        "organizer": "Open Finance Forum",
        "category": "Finance",
        "format": "In person",
        "deadline": "2027-02-16",
        "start": "2027-03-06",
        "eligibility": "University students aged 18+",
        "prize": "$10,000 in awards",
        "description": "Create clearer, more accessible ways for people to manage money.",
        "tags": ["finance", "web", "data", "security", "beginner-friendly"],
        "level": "All levels",
    },
    {
        "id": "accessibility-makers",
        "name": "Accessibility Makers",
        "organizer": "Inclusive Tech Studio",
        "category": "Accessibility",
        "format": "Online",
        "deadline": "2027-02-22",
        "start": "2027-03-01",
        "eligibility": "Open to all; lived experience is valued",
        "prize": "Product coaching + $4,000",
        "description": "Design and build technology that makes everyday tasks more accessible.",
        "tags": ["accessibility", "design", "web", "mobile", "social impact"],
        "level": "All levels",
    },
    {
        "id": "smart-cities-weekend",
        "name": "Smart Cities Weekend",
        "organizer": "Urban Futures Lab",
        "category": "Civic tech",
        "format": "Hybrid",
        "deadline": "2027-03-04",
        "start": "2027-03-19",
        "eligibility": "Teams of 2–4; students and community members",
        "prize": "$7,500 in awards",
        "description": "Use open data and thoughtful design to improve life in cities.",
        "tags": ["civic tech", "cities", "data", "IoT", "web"],
        "level": "Intermediate",
    },
    {
        "id": "edtech-open",
        "name": "EdTech Open",
        "organizer": "Learning Futures",
        "category": "Education",
        "format": "Online",
        "deadline": "2027-03-12",
        "start": "2027-03-20",
        "eligibility": "Open to students, educators, and developers",
        "prize": "Mentorship + $5,000",
        "description": "Build tools that make learning more engaging and available to everyone.",
        "tags": ["education", "learning", "AI", "web", "beginner-friendly"],
        "level": "All levels",
    },
]

IDEA_SEEDS = {
    "climate": (
        "Neighborhood Climate Map",
        "Combine public weather and tree-canopy data to help residents find cooler walking routes.",
        ["Python", "Flask", "Leaflet", "Open-Meteo API"],
    ),
    "health": (
        "Small Steps Wellness",
        "Create a privacy-first habit companion that turns a user's chosen wellness goal into gentle daily check-ins.",
        ["JavaScript", "Flask", "SQLite", "Chart.js"],
    ),
    "education": (
        "Study Buddy Builder",
        "Turn a learner's notes into a simple revision plan with short quizzes and progress tracking.",
        ["Python", "Flask", "HTML/CSS", "SQLite"],
    ),
    "finance": (
        "Clear-Cost Planner",
        "Help people compare recurring costs and see how small changes affect a monthly budget.",
        ["JavaScript", "Flask", "Chart.js", "SQLite"],
    ),
    "accessibility": (
        "Access Notes",
        "Let community members share practical accessibility notes about public places in a searchable map.",
        ["HTML/CSS", "JavaScript", "Flask", "OpenStreetMap"],
    ),
    "default": (
        "Community Signal",
        "Collect local challenges, group similar requests, and help a community turn the most urgent one into an action plan.",
        ["Python", "Flask", "HTML/CSS", "SQLite"],
    ),
}


def _text(value: Any, limit: int = 180) -> str:
    """Return a trimmed, bounded string from untrusted JSON input."""
    if not isinstance(value, str):
        return ""
    return value.strip()[:limit]


def _terms(value: Any) -> set[str]:
    if isinstance(value, list):
        value = " ".join(item for item in value if isinstance(item, str))
    return {term.lower() for term in re.findall(r"[\w+#.-]+", _text(value, 500))}


def _days_left(deadline: str) -> int:
    return (date.fromisoformat(deadline) - date.today()).days


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api/hackathons")
def list_hackathons():
    query = _text(request.args.get("q")).lower()
    category = _text(request.args.get("category")).lower()
    mode = _text(request.args.get("format")).lower()

    results = []
    for event in HACKATHONS:
        searchable = " ".join(
            [event["name"], event["organizer"], event["description"], event["category"], *event["tags"]]
        ).lower()
        if query and query not in searchable:
            continue
        if category and category != "all" and event["category"].lower() != category:
            continue
        if mode and mode != "all" and event["format"].lower() != mode:
            continue
        results.append({**event, "days_left": _days_left(event["deadline"])})
    categories = sorted({event["category"] for event in HACKATHONS})
    return jsonify({"items": results, "total": len(results), "categories": categories, "demo_data": True})


@app.post("/api/recommendations")
def recommend():
    payload = request.get_json(silent=True) or {}
    interests = _terms(payload.get("interests", []))
    skills = _terms(payload.get("skills", []))
    experience = _text(payload.get("experience"), 40).lower()
    preferred_format = _text(payload.get("format"), 30).lower()
    algorithm = _text(payload.get("algorithm"), 20).lower() or "balanced"
    if algorithm not in {"balanced", "tfidf"}:
        return jsonify({"error": "Choose the balanced or TF-IDF recommendation method."}), 400

    ranked = []
    documents = [
        Counter(re.findall(
            r"[\w+#.-]+",
            " ".join([event["name"], event["category"], event["description"], *event["tags"]]).lower(),
        ))
        for event in HACKATHONS
    ]
    document_frequency = Counter(
        term for document in documents for term in document
    )
    document_count = len(documents)

    for event, document in zip(HACKATHONS, documents):
        tags = _terms(event["tags"])
        overlap = sorted(interests.intersection(tags) | skills.intersection(tags))
        if algorithm == "tfidf":
            query_terms = interests | skills
            matched_terms = sorted(query_terms.intersection(document))
            display_terms = {}
            for term in re.findall(
                r"[\w+#.-]+",
                " ".join([event["name"], event["category"], *event["tags"], event["description"]]),
            ):
                display_terms.setdefault(term.lower(), term)
            weighted_document = {
                term: (1 + math.log(count)) * (math.log((document_count + 1) / (document_frequency[term] + 1)) + 1)
                for term, count in document.items()
            }
            weighted_query = {
                term: math.log((document_count + 1) / (document_frequency[term] + 1)) + 1
                for term in query_terms.intersection(document_frequency)
            }
            dot_product = sum(
                weighted_document[term] * weighted_query[term]
                for term in weighted_query
                if term in weighted_document
            )
            document_norm = math.sqrt(sum(weight * weight for weight in weighted_document.values()))
            query_norm = math.sqrt(sum(weight * weight for weight in weighted_query.values()))
            similarity = dot_product / (document_norm * query_norm) if document_norm and query_norm else 0
            score = round(similarity * 100)
            reasons = [f"Matches {display_terms.get(term, term)}" for term in matched_terms[:2]]
        else:
            score = min(98, 48 + len(overlap) * 13)
            reasons = [f"Matches {term}" for term in overlap[:2]]

        if preferred_format and preferred_format in event["format"].lower():
            score = min(100 if algorithm == "tfidf" else 98, score + 8)
            reasons.append(f"Available {event['format'].lower()}")
        if experience in {"beginner", "new", "student"} and "beginner-friendly" in tags:
            score = min(100 if algorithm == "tfidf" else 98, score + 7)
            if algorithm == "tfidf":
                reasons.append("Beginner friendly")
        if not reasons:
            reasons.append(f"Explore the {event['category'].lower()} track")
        ranked.append({**event, "score": score, "reasons": reasons, "days_left": _days_left(event["deadline"])})

    ranked.sort(key=lambda event: (-event["score"], event["deadline"]))
    return jsonify({"items": ranked[:4], "total": len(ranked), "algorithm": algorithm})


@app.post("/api/ideas")
def generate_ideas():
    payload = request.get_json(silent=True) or {}
    theme = _text(payload.get("theme"), 100)
    if not theme:
        return jsonify({"error": "Add a theme or challenge to get started."}), 400

    terms = _terms(theme)
    if "climate" in terms or "environment" in terms or "sustainability" in terms:
        seed = IDEA_SEEDS["climate"]
    elif "health" in terms or "wellness" in terms:
        seed = IDEA_SEEDS["health"]
    elif "education" in terms or "learning" in terms or "school" in terms:
        seed = IDEA_SEEDS["education"]
    elif "finance" in terms or "money" in terms or "budget" in terms:
        seed = IDEA_SEEDS["finance"]
    elif "accessibility" in terms or "inclusive" in terms:
        seed = IDEA_SEEDS["accessibility"]
    else:
        seed = IDEA_SEEDS["default"]

    title, description, stack = seed
    ideas = [
        {
            "title": title,
            "description": description,
            "stack": stack,
            "first_step": f"Talk to 3 potential users about: {theme}.",
        },
        {
            "title": f"{theme.title()} Starter Kit",
            "description": f"Make a focused, beginner-friendly guide that helps people take one useful first step on {theme.lower()}.",
            "stack": ["HTML/CSS", "JavaScript", "Flask"],
            "first_step": "Sketch the one-page experience and test it with a teammate.",
        },
        {
            "title": f"{theme.title()} Community Board",
            "description": f"Build a small hub where people can share needs, resources, and progress related to {theme.lower()}.",
            "stack": ["Python", "Flask", "SQLite", "Bootstrap"],
            "first_step": "Write down the three pieces of information a useful post needs.",
        },
    ]
    return jsonify({"ideas": ideas})


@app.post("/api/assistant")
def assistant_reply():
    payload = request.get_json(silent=True) or {}
    question = _text(payload.get("question"), 500)
    if not question:
        return jsonify({"error": "Type a question first."}), 400

    lowered = question.lower()
    if any(word in lowered for word in ("eligib", "allowed", "who can", "student")):
        answer = (
            "Eligibility varies by event. Check the organizer's official rules for age, location, team size, "
            "student status, and whether a project must be new. The listings here are demo data, so verify each "
            "event before applying."
        )
    elif any(word in lowered for word in ("pitch", "presentation", "demo", "slides")):
        answer = (
            "A clear 3-minute pitch can cover: the problem (30 sec), who has it and what you learned (30 sec), "
            "your solution and live demo (90 sec), then impact and next steps (30 sec). Rehearse a backup demo "
            "video or screenshots in case the network fails."
        )
    elif any(word in lowered for word in ("idea", "project", "what should", "build")):
        answer = (
            "Start with one specific person and problem. Interview a few people, choose the smallest useful "
            "solution, and build one end-to-end feature before adding extras. Try the Project Ideas page to "
            "generate a starting point for your theme."
        )
    elif any(word in lowered for word in ("stack", "technology", "tech", "framework")):
        answer = (
            "Choose tools your team can already use. For a web MVP, Flask + HTML/CSS/JavaScript is a solid "
            "starting point; add a database only when you need persistent shared data. Keep integrations optional "
            "so your demo still works if an API is unavailable."
        )
    elif any(word in lowered for word in ("deadline", "plan", "schedule", "time")):
        answer = (
            "Work backward from the submission deadline: reserve time for a working core feature, testing, "
            "the pitch, and a buffer. Add each event to the Deadlines page to keep your dates visible."
        )
    else:
        answer = (
            "I can help you choose an idea, technology stack, project scope, or pitch plan. Tell me your theme, "
            "team experience, and time available, and I’ll suggest a practical next step."
        )
    return jsonify({"answer": answer})


if __name__ == "__main__":
    app.run(debug=True)
