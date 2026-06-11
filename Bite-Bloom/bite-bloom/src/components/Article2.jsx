import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import { getArticles } from "../services/api";

import {
  Clock3,
  ArrowRight,
  X,
  Loader2,
  Search
} from "lucide-react";

function Article2() {
  const [articles, setArticles] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Articles Data
  const defaultArticles = [
    {
      id: 1,
      category: "Weight Loss",
      categoryColor: "bg-orange-500",
      title: "10 Foods That Speed Up Metabolism",
      description:
        "Discover science-backed foods that naturally boost your metabolic rate and help burn fat faster.",
      readTime: "5 min read",
      image:
        "https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=800",
      content:
        "Metabolism plays a major role in weight management. Foods like green tea, eggs, chili peppers, salmon, and coffee can naturally improve calorie burning. Protein-rich foods increase thermogenesis, helping your body burn more energy during digestion. Regular hydration and balanced meals further support metabolism. Including fiber-rich vegetables and healthy fats can also stabilize blood sugar levels and reduce cravings.",
    },

    {
      id: 2,
      category: "Muscle Gain",
      categoryColor: "bg-green-500",
      title: "High Protein Meals for Muscle Building",
      description:
        "A complete guide to protein-rich meals that support muscle synthesis and recovery post-workout.",
      readTime: "7 min read",
      image:
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=800",
      content:
        "Protein is essential for muscle growth and repair. Meals including chicken breast, eggs, Greek yogurt, quinoa, tofu, and lean beef provide high-quality protein. Consuming protein after workouts helps recovery and supports muscle synthesis. Balanced meals with complex carbohydrates and healthy fats improve performance and energy levels during strength training.",
    },

    {
      id: 3,
      category: "Medical Nutrition",
      categoryColor: "bg-blue-500",
      title: "Diabetic Diet: What to Eat & Avoid",
      description:
        "Comprehensive dietary guide for managing blood sugar levels through smart food choices.",
      readTime: "8 min read",
      image:
        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=800",
      content:
        "Managing diabetes requires balanced nutrition. Focus on whole grains, vegetables, lean proteins, and healthy fats while avoiding sugary drinks and refined carbohydrates. Portion control and regular meal timing help maintain stable blood sugar levels. Foods rich in fiber improve digestion and reduce glucose spikes.",
    },

    {
      id: 4,
      category: "Lifestyle",
      categoryColor: "bg-purple-500",
      title: "Healthy Eating Habits for Busy Lifestyles",
      description:
        "Practical tips for maintaining a nutritious diet even with a packed schedule and limited time.",
      readTime: "4 min read",
      image:
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=800",
      content:
        "Busy schedules often lead to unhealthy eating. Meal prepping, healthy snacks, hydration, and mindful eating can help maintain proper nutrition. Planning meals ahead saves time and reduces reliance on fast food. Keeping fruits, nuts, and yogurt available supports healthy choices during hectic days.",
    },

    {
      id: 5,
      category: "Weight Loss",
      categoryColor: "bg-orange-500",
      title: "The Truth About Intermittent Fasting",
      description:
        "Evidence-based breakdown of intermittent fasting methods and who benefits most from them.",
      readTime: "6 min read",
      image:
        "https://images.unsplash.com/photo-1498837167922-ddd27525d352?q=80&w=800",
      content:
        "Intermittent fasting involves structured eating windows. Popular methods include 16:8 fasting and alternate-day fasting. It may support weight loss, improve insulin sensitivity, and reduce calorie intake. However, fasting should be combined with balanced nutrition and should not replace healthy eating habits.",
    },

    {
      id: 6,
      category: "Nutrition Science",
      categoryColor: "bg-yellow-500",
      title: "Micronutrients: The Overlooked Key to Health",
      description:
        "Why vitamins and minerals matter just as much as macros in your daily nutrition plan.",
      readTime: "9 min read",
      image:
        "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=800",
      content:
        "Micronutrients such as vitamins and minerals support immunity, bone strength, energy production, and brain function. Deficiencies can lead to fatigue and weakened health. Including fruits, vegetables, seeds, dairy, and whole foods ensures proper micronutrient intake for overall wellness.",
    },
  ];

  const [loading, setLoading] = useState(true);

  // Load articles
  useEffect(() => {
    const fetchLiveArticles = async () => {
      try {
        setLoading(true);
        const data = await getArticles();
        if (data && data.length > 0) {
          setArticles(data);
        } else {
          setArticles(defaultArticles);
        }
      } catch (err) {
        console.error("Failed to fetch articles from DB", err);
        setArticles(defaultArticles);
      } finally {
        setLoading(false);
      }
    };
    fetchLiveArticles();
  }, []);

  // Selected Article State
  const [selectedArticle, setSelectedArticle] = useState(null);

  const filteredArticles = articles.filter((article) => {
    const matchesSearch =
      (article.title || "").toLowerCase().includes(search.toLowerCase()) ||
      (article.description || "").toLowerCase().includes(search.toLowerCase()) ||
      (article.content || "").toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" ||
      (article.category || "").toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  return (

    <DashboardLayout>

      <div className="min-h-screen bg-[#120401] text-white p-4 sm:p-6 lg:p-8">

        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">
            Articles & Resources
          </h1>
          <p className="text-gray-400">
            Expert nutrition knowledge curated for you
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col xl:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
            <input
              type="text"
              placeholder="Search articles by title, summary, or content..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#2a120d] border border-[#5a2c1f] rounded-2xl py-3.5 pl-12 pr-4 outline-none text-white focus:border-orange-500 text-sm transition"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {["All", "Weight Loss", "Muscle Gain", "Medical Nutrition", "Lifestyle", "Nutrition Science"].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition duration-200 ${
                  selectedCategory === cat
                    ? "bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/15"
                    : "bg-[#2a120d] border-[#5a2c1f] hover:border-orange-500/30 text-gray-300"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Articles Grid */}
        {loading ? (
          <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4">
            <Loader2 className="text-orange-500 animate-spin" size={48} />
            <p className="text-gray-400 text-sm">Loading articles database...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredArticles.map((article) => (
              <div
                key={article.id}
                className="bg-[#2a120d] border border-[#5a2c1f] rounded-3xl overflow-hidden hover:scale-[1.02] transition duration-300 shadow-lg"
              >
                {/* Image */}
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                  {/* Category Badge */}
                  <div
                    className={`${article.categoryColor || "bg-orange-500"} absolute top-4 left-4 text-xs font-semibold px-3 py-1 rounded-full`}
                  >
                    {article.category}
                  </div>
                </div>

                {/* Content */}
                <div className="p-5">
                  <h2 className="text-xl font-bold mb-3 line-clamp-2">
                    {article.title}
                  </h2>
                  <p className="text-gray-400 text-sm mb-5 line-clamp-3">
                    {article.description}
                  </p>
                  {/* Footer */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                      <Clock3 size={15} />
                      {article.readTime}
                    </div>
                    <button
                      onClick={() => setSelectedArticle(article)}
                      className="text-orange-400 flex items-center gap-1 hover:text-orange-300 transition font-semibold"
                    >
                      Read More
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredArticles.length === 0 && (
              <div className="col-span-full text-center text-gray-500 py-12">
                No matching articles found.
              </div>
            )}
          </div>
        )}

        {/* Article Modal */}
        {selectedArticle && (

          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">

            <div className="bg-[#1d0905] border border-[#5a2c1f] rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">

              {/* Image */}
              <div className="relative h-72">

                <img
                  src={selectedArticle.image}
                  alt={selectedArticle.title}
                  className="w-full h-full object-cover rounded-t-3xl"
                />

                {/* Close Button */}
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 transition p-2 rounded-full"
                >
                  <X size={22} />
                </button>

              </div>

              {/* Article Content */}
              <div className="p-6 sm:p-8">

                <div
                  className={`${selectedArticle.categoryColor} inline-block px-4 py-1 rounded-full text-sm font-semibold mb-4`}
                >
                  {selectedArticle.category}
                </div>

                <h1 className="text-3xl font-bold mb-4">
                  {selectedArticle.title}
                </h1>

                <div className="flex items-center gap-2 text-gray-400 mb-6">

                  <Clock3 size={16} />

                  {selectedArticle.readTime}

                </div>

                <div 
                  className="text-gray-300 leading-8 text-lg"
                  dangerouslySetInnerHTML={{ __html: selectedArticle.content }}
                />

                {/* Extra Information */}
                <div className="mt-8 bg-[#2a120d] border border-[#5a2c1f] rounded-2xl p-5">

                  <h3 className="text-xl font-bold mb-3 text-orange-400">
                    Personalized Nutrition Tip
                  </h3>

                  <p className="text-gray-300 leading-7">
                    Based on your recent activity and nutrition goals,
                    maintaining consistent meal timing and hydration can
                    significantly improve your energy levels and metabolism.
                    Try combining lean proteins, healthy fats, and fiber-rich
                    foods in every meal for balanced nutrition.
                  </p>

                </div>

              </div>

            </div>

          </div>

        )}

      </div>

    </DashboardLayout>
  );
}

export default Article2;