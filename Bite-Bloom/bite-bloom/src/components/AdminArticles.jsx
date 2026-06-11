import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { Plus, Trash2, BookOpen, Clock, FileText, Image as ImageIcon, Search } from "lucide-react";
import { getArticles, createAdminArticle, deleteAdminArticle } from "../services/api";
import { Editor } from "@tinymce/tinymce-react";

function AdminArticles() {
  const [articles, setArticles] = useState([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Weight Loss");
  const [description, setDescription] = useState("");
  const [readTime, setReadTime] = useState("5 min read");
  const [image, setImage] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const defaultArticles = [
    {
      category: "Weight Loss",
      categoryColor: "bg-orange-500",
      title: "10 Foods That Speed Up Metabolism",
      description: "Discover science-backed foods that naturally boost your metabolic rate and help burn fat faster.",
      readTime: "5 min read",
      image: "https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=800",
      content: "Metabolism plays a major role in weight management. Foods like green tea, eggs, chili peppers, salmon, and coffee can naturally improve calorie burning. Protein-rich foods increase thermogenesis, helping your body burn more energy during digestion. Regular hydration and balanced meals further support metabolism. Including fiber-rich vegetables and healthy fats can also stabilize blood sugar levels and reduce cravings."
    },
    {
      category: "Muscle Gain",
      categoryColor: "bg-green-500",
      title: "High Protein Meals for Muscle Building",
      description: "A complete guide to protein-rich meals that support muscle synthesis and recovery post-workout.",
      readTime: "7 min read",
      image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=800",
      content: "Protein is essential for muscle growth and repair. Meals including chicken breast, eggs, Greek yogurt, quinoa, tofu, and lean beef provide high-quality protein. Consuming protein after workouts helps recovery and supports muscle synthesis. Balanced meals with complex carbohydrates and healthy fats improve performance and energy levels during strength training."
    },
    {
      category: "Medical Nutrition",
      categoryColor: "bg-blue-500",
      title: "Diabetic Diet: What to Eat & Avoid",
      description: "Comprehensive dietary guide for managing blood sugar levels through smart food choices.",
      readTime: "8 min read",
      image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=800",
      content: "Managing diabetes requires balanced nutrition. Focus on whole grains, vegetables, lean proteins, and healthy fats while avoiding sugary drinks and refined carbohydrates. Portion control and regular meal timing help maintain stable blood sugar levels. Foods rich in fiber improve digestion and reduce glucose spikes."
    }
  ];

  const loadArticles = async () => {
    try {
      setLoading(true);
      let list = await getArticles();
      if (!list || list.length === 0) {
        // Auto seed
        for (const art of defaultArticles) {
          await createAdminArticle(art);
        }
        list = await getArticles();
      }
      setArticles(list);
    } catch (e) {
      console.error("Failed to load articles", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArticles();
  }, []);

  const getCategoryColor = (cat) => {
    switch (cat) {
      case "Weight Loss": return "bg-orange-500";
      case "Muscle Gain": return "bg-green-500";
      case "Medical Nutrition": return "bg-blue-500";
      case "Lifestyle": return "bg-purple-500";
      default: return "bg-yellow-500";
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !content.trim()) {
      alert("Please fill in the title, summary, and article content.");
      return;
    }

    const imgUrl = image.trim() || "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=800";
    
    try {
      await createAdminArticle({
        category,
        categoryColor: getCategoryColor(category),
        title: title.trim(),
        description: description.trim(),
        readTime,
        image: imgUrl,
        content: content.trim()
      });

      // Reset Form
      setTitle("");
      setDescription("");
      setImage("");
      setContent("");
      setReadTime("5 min read");

      alert("Article published successfully!");
      loadArticles();
    } catch (err) {
      console.error(err);
      alert("Failed to publish article: " + err.message);
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = await window.customConfirm("Are you sure you want to delete this article?");
    if (confirmDelete) {
      try {
        await deleteAdminArticle(id);
        alert("Article deleted successfully!");
        loadArticles();
      } catch (err) {
        console.error(err);
        alert("Failed to delete article: " + err.message);
      }
    }
  };

  const filteredArticles = articles.filter(art => 
    (art.title || "").toLowerCase().includes(search.toLowerCase()) ||
    (art.category || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="animate-fadeIn">
        <h1 className="text-4xl font-bold mb-2 flex items-center gap-2">
          <BookOpen className="text-blue-500" />
          Manage Articles
        </h1>
        <p className="text-gray-400 mb-8">Create and publish health, weight-loss, and wellness articles for users.</p>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          
          {/* EDITOR FORM */}
          <div className="xl:col-span-2 bg-[#25110d]/80 border border-[#3a1d15] rounded-3xl p-6 backdrop-blur-md">
            <h2 className="text-xl font-bold text-orange-400 mb-6 flex items-center gap-2">
              <Plus size={20} /> Publish New Article
            </h2>

            <form onSubmit={handlePublish} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 5 Benefits of Hydration"
                    className="w-full bg-[#341b16] border border-[#522d25] rounded-xl px-4 py-3 outline-none text-white focus:border-blue-500 text-sm transition"
                  />
                </div>
                <div>
                  <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#341b16] border border-[#522d25] rounded-xl px-4 py-3 outline-none text-white focus:border-blue-500 text-sm transition"
                  >
                    <option value="Weight Loss">Weight Loss</option>
                    <option value="Muscle Gain">Muscle Gain</option>
                    <option value="Medical Nutrition">Medical Nutrition</option>
                    <option value="Lifestyle">Lifestyle</option>
                    <option value="Nutrition Science">Nutrition Science</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">Read Time</label>
                  <input
                    type="text"
                    value={readTime}
                    onChange={(e) => setReadTime(e.target.value)}
                    placeholder="e.g. 5 min read"
                    className="w-full bg-[#341b16] border border-[#522d25] rounded-xl px-4 py-3 outline-none text-white focus:border-blue-500 text-sm transition"
                  />
                </div>
                <div>
                  <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">Image URL (Optional)</label>
                  <input
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="Paste Unsplash image address"
                    className="w-full bg-[#341b16] border border-[#522d25] rounded-xl px-4 py-3 outline-none text-white focus:border-blue-500 text-sm transition"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">Short Summary</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter a brief, engaging summary of the article..."
                  className="w-full bg-[#341b16] border border-[#522d25] rounded-xl px-4 py-3 outline-none text-white focus:border-blue-500 text-sm transition resize-none"
                />
              </div>

              <div>
                <label className="text-gray-300 text-xs font-semibold uppercase tracking-wider block mb-2">Full Content</label>
                <div className="rounded-xl overflow-hidden border border-[#522d25]">
                  <Editor
                    tinymceScriptSrc="/tinymce/tinymce.min.js"
                    value={content}
                    onEditorChange={(newContent) => setContent(newContent)}
                    init={{
                      height: 400,
                      menubar: false,
                      branding: false,
                      promotion: false,
                      skin: "oxide-dark",
                      content_css: "dark",
                      plugins: [
                        "advlist autolink lists link image charmap print preview anchor",
                        "searchreplace visualblocks code fullscreen",
                        "insertdatetime media table paste code help wordcount"
                      ],
                      toolbar: "undo redo | formatselect | bold italic backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | help",
                      content_style: "body { font-family:Inter,Helvetica,Arial,sans-serif; font-size:14px; background-color: #341b16; color: #fff; }"
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 transition px-8 py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs shadow-lg shadow-blue-500/10"
                >
                  Publish Article
                </button>
              </div>
            </form>
          </div>

          {/* ACTIVE ARTICLES SIDEBAR */}
          <div className="bg-[#1f0a07] border border-[#3a1d15] rounded-3xl p-5 backdrop-blur-md">
            <h2 className="text-xl font-bold text-orange-400 mb-4 flex items-center gap-2">
              <FileText size={18} /> Published ({filteredArticles.length})
            </h2>

            {/* Search Box */}
            <div className="relative mb-4">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search published..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#341b16] border border-[#522d25] rounded-xl py-2 pl-9 pr-3 outline-none text-white focus:border-blue-500 text-xs transition"
              />
            </div>

            <div className="space-y-4 max-h-[550px] overflow-y-auto pr-1">
              {filteredArticles.map(art => (
                <div
                  key={art.id}
                  className="bg-[#2a120d] border border-[#4a261d] rounded-2xl p-4 flex gap-4 hover:border-orange-500/20 transition group"
                >
                  <img
                    src={art.image}
                    alt={art.title}
                    className="w-16 h-16 rounded-xl object-cover border border-[#44221a]"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <span className={`${art.categoryColor || "bg-orange-500"} text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider text-white`}>
                        {art.category}
                      </span>
                      <h3 className="text-sm font-bold text-white truncate mt-1.5" title={art.title}>
                        {art.title}
                      </h3>
                    </div>

                    <div className="flex justify-between items-center mt-2">
                      <span className="text-[10px] text-gray-400 flex items-center gap-1">
                        <Clock size={10} /> {art.readTime}
                      </span>
                      <button
                        onClick={() => handleDelete(art.id)}
                        className="text-red-400 hover:text-red-300 transition p-1 hover:bg-red-500/10 rounded-lg opacity-80 group-hover:opacity-100"
                        title="Delete Article"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {filteredArticles.length === 0 && (
                <p className="text-center text-xs text-gray-500 py-8">
                  {articles.length === 0 ? "No articles published. Publish one above!" : "No matching articles found."}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminArticles;
