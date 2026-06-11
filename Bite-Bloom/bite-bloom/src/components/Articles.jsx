import { useState, useEffect } from "react";
import { getArticles } from "../services/api";

export default function Articles() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadArticles = async () => {
      try {
        setLoading(true);
        const data = await getArticles();
        setArticles(data);
      } catch (e) {
        console.error("Failed to load articles", e);
      } finally {
        setLoading(false);
      }
    };
    loadArticles();
  }, []);

  return (
    <div className="min-h-screen bg-[#1a0d07] text-white px-6 py-16">
      {/* Title */}
      <div className="text-center mb-12">
        <p className="text-orange-400 font-medium">Latest Insights</p>
        <h1 className="text-4xl font-bold mt-2">
          Health & <span className="text-orange-500">Nutrition Articles</span>
        </h1>
        <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
          Stay updated with expert tips, guides, and research on nutrition.
        </p>
      </div>

      {/* Loading Indicator */}
      {loading && (
        <div className="text-center text-gray-500 py-20 text-lg">
          Loading health articles database...
        </div>
      )}

      {/* Articles Grid */}
      {!loading && (
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {articles.map((art) => (
            <div key={art.id} className="bg-[#2a140c] rounded-xl overflow-hidden shadow-lg border border-[#3e1e13] flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300">
              <div>
                <img
                  src={art.image || "https://images.unsplash.com/photo-1498837167922-ddd27525d352"}
                  alt={art.title}
                  className="h-48 w-full object-cover"
                />
                <div className="p-5">
                  <span className={`${art.categoryColor || "bg-orange-500"} text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider text-white`}>
                    {art.category}
                  </span>
                  <h3 className="text-lg font-bold mt-3 leading-snug">
                    {art.title}
                  </h3>
                  <p className="text-gray-400 text-sm mt-2 leading-relaxed line-clamp-3">
                    {art.description}
                  </p>
                </div>
              </div>
              <div className="p-5 pt-0 flex justify-between items-center">
                <span className="text-xs text-gray-500">{art.readTime || "5 min read"}</span>
                <button
                  onClick={() => alert(`Title: ${art.title}\n\nContent:\n${art.content}`)}
                  className="text-orange-400 hover:underline text-sm font-semibold"
                >
                  Read More →
                </button>
              </div>
            </div>
          ))}
          {articles.length === 0 && (
            <div className="col-span-3 text-center text-gray-500 py-10">
              No health articles published yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}