import unittest

from app import app


class HackathonAssistantTests(unittest.TestCase):
    def setUp(self):
        app.config["TESTING"] = True
        self.client = app.test_client()

    def test_homepage_renders_dashboard(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Make your next idea", response.data)

    def test_hackathon_search_filters_by_topic(self):
        response = self.client.get("/api/hackathons?q=climate")
        payload = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(payload["total"], 1)
        self.assertEqual(payload["items"][0]["id"], "climate-action-lab")

    def test_recommendations_rank_matching_interests_first(self):
        response = self.client.post(
            "/api/recommendations",
            json={"interests": ["climate"], "format": "Online", "experience": "beginner"},
        )
        payload = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(payload["items"][0]["id"], "climate-action-lab")
        self.assertIn("Matches climate", payload["items"][0]["reasons"])

    def test_tfidf_recommendations_surface_rare_skill_matches(self):
        response = self.client.post(
            "/api/recommendations",
            json={"interests": ["NLP"], "algorithm": "tfidf"},
        )
        payload = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(payload["algorithm"], "tfidf")
        self.assertEqual(payload["items"][0]["id"], "ai-for-everyone")
        self.assertIn("Matches NLP", payload["items"][0]["reasons"])

    def test_recommendations_reject_unknown_algorithm(self):
        response = self.client.post("/api/recommendations", json={"algorithm": "unknown"})
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())

    def test_ideas_require_a_theme(self):
        response = self.client.post("/api/ideas", json={"theme": " "})
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())

    def test_ideas_return_a_stack_and_first_step(self):
        response = self.client.post("/api/ideas", json={"theme": "climate"})
        payload = response.get_json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(payload["ideas"]), 3)
        self.assertTrue(payload["ideas"][0]["stack"])
        self.assertTrue(payload["ideas"][0]["first_step"])

    def test_assistant_returns_pitch_guidance(self):
        response = self.client.post("/api/assistant", json={"question": "How do I pitch my project?"})
        self.assertEqual(response.status_code, 200)
        self.assertIn("3-minute pitch", response.get_json()["answer"])


if __name__ == "__main__":
    unittest.main()
