import axios from "axios";
import { env } from "../config/env.js";

const client = axios.create({ baseURL: env.aiServiceUrl, timeout: 5000 });

export async function getAICoach(topicMetrics: any[], attemptFeatures: any) {
  try {
    const [recommendations, prediction, plan, weakTopics] = await Promise.all([
      client.post("/recommendations", { topics: topicMetrics }),
      client.post("/predict-performance", attemptFeatures),
      client.post("/revision-plan", { topics: topicMetrics, days: 7 }),
      client.post("/weak-topics", { topics: topicMetrics })
    ]);
    return {
      recommendations: recommendations.data.recommendations,
      prediction: prediction.data,
      revision_plan: plan.data.plan,
      weak_topics: weakTopics.data.weak_topics
    };
  } catch {
    const sorted = [...topicMetrics].sort((a,b) => a.accuracy - b.accuracy);
    return {
      recommendations: sorted.slice(0,3).map((t, i) => ({
        topic: t.topic_name,
        priority: i === 0 ? "high" : "medium",
        reason: `Your current accuracy in ${t.topic_name} is ${Math.round(t.accuracy)}%.`,
        suggested_questions: t.accuracy < 50 ? 25 : 15
      })),
      prediction: {
        predicted_score: Math.max(0, Math.min(100, attemptFeatures.average_score || 0)),
        confidence: 0.55,
        trend: attemptFeatures.trend > 2 ? "improving" : attemptFeatures.trend < -2 ? "declining" : "stable",
        risk_level: (attemptFeatures.average_score || 0) >= 75 ? "Low" : (attemptFeatures.average_score || 0) >= 50 ? "Moderate" : "High"
      },
      weak_topics: sorted.filter(t => t.accuracy < 60).map(t => ({
        topic: t.topic_name,
        severity: t.accuracy < 40 ? "critical" : "high",
        accuracy: t.accuracy,
        response_time: t.average_time || 0,
        trend: t.recent_trend || 0,
        reason: `Accuracy is ${Math.round(t.accuracy)}% with a ${Number(t.recent_trend || 0).toFixed(1)} point recent trend.`
      })),
      revision_plan: Array.from({length:7}, (_, i) => ({
        day: i + 1,
        topic: sorted[i % Math.max(sorted.length,1)]?.topic_name || "Mixed revision",
        activity: i === 6 ? "Attempt a full mock quiz" : "Review concepts and solve practice questions"
      }))
    };
  }
}
