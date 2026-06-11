import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { getFoodItems, createFoodItem, updateFoodItem, deleteFoodItem } from "../services/api";
import { getFoodImage } from "../utils/foodImages";

function FoodDatabase() {
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Protein");
  const [calories, setCalories] = useState(100);
  const [protein, setProtein] = useState(10);
  const [carbs, setCarbs] = useState(20);
  const [fat, setFat] = useState(5);
  const [imageUrl, setImageUrl] = useState("");
  const [selectedGoals, setSelectedGoals] = useState([]);
  const [selectedMealTypes, setSelectedMealTypes] = useState([]);

  const goalOptions = [
    { value: "weight-loss", label: "Weight Loss" },
    { value: "muscle-gain", label: "Muscle Gain" },
    { value: "keto-diet", label: "Keto Diet" },
    { value: "vegan-plan", label: "Vegan Plan" },
    { value: "diabetic-care", label: "Diabetic Care" },
    { value: "balanced-nutrition", label: "Balanced Nutrition" }
  ];

  const mealTypeOptions = [
    { value: "Breakfast", label: "Breakfast" },
    { value: "Lunch", label: "Lunch" },
    { value: "Snacks", label: "Snacks" },
    { value: "Dinner", label: "Dinner" }
  ];

  const loadFoods = async () => {
    try {
      setLoading(true);
      const data = await getFoodItems();
      setFoods(data);
    } catch (e) {
      console.error("Failed to load food database", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFoods();
  }, []);

  /* SEARCH FILTER */
  const filteredFoods = foods.filter((food) => {
    const name = (food.name || "").toLowerCase();
    const category = (food.category || "").toLowerCase();
    const query = search.toLowerCase();
    return name.includes(query) || category.includes(query);
  });

  /* DELETE FOOD */
  const handleDelete = async (id) => {
    const confirmDelete = await window.customConfirm(
      "Are you sure you want to delete this food item?"
    );

    if (confirmDelete) {
      try {
        await deleteFoodItem(id);
        alert("Food item deleted successfully!");
        loadFoods();
      } catch (e) {
        console.error(e);
        alert("Failed to delete food item: " + e.message);
      }
    }
  };

  /* EDIT FOOD */
  const handleEdit = (food) => {
    setSelectedFood(food);
    setName(food.name || "");
    setCategory(food.category || "Protein");
    setCalories(food.calories || 0);
    setProtein(food.protein || 0);
    setCarbs(food.carbs || 0);
    setFat(food.fat || 0);
    setImageUrl(food.imageUrl || "");
    setSelectedGoals(food.goals || []);
    setSelectedMealTypes(food.mealTypes || []);
    setShowEditModal(true);
  };

  const handleOpenAdd = () => {
    setName("");
    setCategory("Protein");
    setCalories(100);
    setProtein(10);
    setCarbs(20);
    setFat(5);
    setImageUrl("");
    setSelectedGoals([]);
    setSelectedMealTypes([]);
    setShowAddModal(true);
  };

  const submitAddFood = async () => {
    if (!name.trim()) {
      alert("Food Name is required!");
      return;
    }
    try {
      await createFoodItem({
        name: name.trim(),
        category,
        calories: Number(calories),
        protein: Number(protein),
        carbs: Number(carbs),
        fat: Number(fat),
        imageUrl: imageUrl.trim(),
        goals: selectedGoals,
        mealTypes: selectedMealTypes
      });
      alert("Food item added successfully!");
      setShowAddModal(false);
      loadFoods();
    } catch (e) {
      console.error(e);
      alert("Failed to add food item: " + e.message);
    }
  };

  const submitEditFood = async () => {
    if (!name.trim()) {
      alert("Food Name is required!");
      return;
    }
    try {
      const foodId = selectedFood.id || selectedFood._id;
      await updateFoodItem(foodId, {
        name: name.trim(),
        category,
        calories: Number(calories),
        protein: Number(protein),
        carbs: Number(carbs),
        fat: Number(fat),
        imageUrl: imageUrl.trim(),
        goals: selectedGoals,
        mealTypes: selectedMealTypes
      });
      alert("Food item updated successfully!");
      setShowEditModal(false);
      loadFoods();
    } catch (e) {
      console.error(e);
      alert("Failed to update food item: " + e.message);
    }
  };

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#140705] text-white px-4 py-4 animate-fadeIn">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-5">
          <div>
            <h1 className="text-[32px] font-bold">Food Database</h1>
            <p className="text-gray-400 text-xs mt-1">
              Manage nutrition foods and dietary information.
            </p>
          </div>

          {/* ADD FOOD BUTTON */}
          <button
            onClick={handleOpenAdd}
            className="mt-4 md:mt-0 flex items-center gap-2 bg-blue-500 hover:bg-blue-600 transition-all duration-300 px-5 py-3 rounded-2xl text-sm font-semibold shadow-lg"
          >
            <Plus className="w-4 h-4" />
            Add Food Item
          </button>
        </div>

        {/* SEARCH */}
        <div className="relative w-full md:w-[320px] mb-5">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search food database..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#22100d] border border-[#3d1e18] rounded-2xl py-3 pl-11 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition-all duration-300"
          />
        </div>

        {/* TABLE */}
        <div className="bg-[#22100d] rounded-3xl border border-[#3d1e18] overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            {loading ? (
              <div className="text-center py-20 text-gray-500">Loading food database items...</div>
            ) : (
              <table className="w-full min-w-[1000px] text-sm">
                {/* TABLE HEAD */}
                <thead className="bg-[#2a140f] border-b border-[#3d1e18]">
                  <tr className="text-gray-400">
                    <th className="text-left px-5 py-4 font-semibold">Food Item</th>
                    <th className="text-left px-5 py-4 font-semibold">Category</th>
                    <th className="text-left px-5 py-4 font-semibold">Calories</th>
                    <th className="text-left px-5 py-4 font-semibold">Protein</th>
                    <th className="text-left px-5 py-4 font-semibold">Carbs</th>
                    <th className="text-left px-5 py-4 font-semibold">Fat</th>
                    <th className="text-center px-5 py-4 font-semibold">Actions</th>
                  </tr>
                </thead>

                {/* TABLE BODY */}
                <tbody>
                  {filteredFoods.map((food) => {
                    const foodId = food.id || food._id;
                    return (
                    <tr
                      key={foodId}
                      className="border-b border-[#2a1712] hover:bg-[#2a140f] transition-all duration-300"
                    >
                      {/* FOOD NAME */}
                      <td className="px-5 py-5 font-semibold text-white whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <img
                            src={food.imageUrl || getFoodImage(food.name, food.category)}
                            alt={food.name}
                            className="w-10 h-10 rounded-xl object-cover border border-[#3d1e18] shadow-md"
                          />
                          <span>{food.name}</span>
                        </div>
                      </td>

                      {/* CATEGORY */}
                      <td className="px-5 py-5 text-gray-300">
                        <div className="font-semibold">{food.category}</div>
                        <div className="flex flex-wrap gap-1 mt-1.5 max-w-[250px]">
                          {food.goals && food.goals.map(g => (
                            <span key={g} className="text-[9px] bg-blue-500/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold uppercase whitespace-nowrap">
                              {g.replace("-", " ")}
                            </span>
                          ))}
                          {food.mealTypes && food.mealTypes.map(m => (
                            <span key={m} className="text-[9px] bg-orange-500/10 border border-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full font-bold uppercase whitespace-nowrap">
                              {m}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* CALORIES */}
                      <td className="px-5 py-5 text-orange-400 font-semibold">
                        {food.calories} kcal
                      </td>

                      {/* PROTEIN */}
                      <td className="px-5 py-5 text-green-400 font-semibold">
                        {food.protein}g
                      </td>

                      {/* CARBS */}
                      <td className="px-5 py-5 text-blue-400 font-semibold">
                        {food.carbs}g
                      </td>

                      {/* FAT */}
                      <td className="px-5 py-5 text-yellow-400 font-semibold">
                        {food.fat}g
                      </td>

                      {/* ACTIONS */}
                      <td className="px-5 py-5">
                        <div className="flex items-center justify-center gap-4">
                          {/* EDIT */}
                          <button
                            onClick={() => handleEdit(food)}
                            className="text-gray-400 hover:text-blue-400 transition-all duration-300"
                            title="Edit Food Item"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {/* DELETE */}
                          <button
                            onClick={() => handleDelete(foodId)}
                            className="text-gray-400 hover:text-red-400 transition-all duration-300"
                            title="Delete Food Item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                  {filteredFoods.length === 0 && (
                    <tr>
                      <td colSpan="7" className="text-center py-10 text-gray-500">
                        No food database items found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ADD FOOD MODAL */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-[#1d0b08] border border-[#3d1e18] rounded-3xl p-6 w-[400px]">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold">Add Food Item</h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Food Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Boiled Rice (1 cup)"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                  >
                    <option value="Beverages">Beverages</option>
                    <option value="Grains">Grains</option>
                    <option value="Protein">Protein</option>
                    <option value="Vegetables">Vegetables</option>
                    <option value="Fruits">Fruits</option>
                    <option value="Nuts">Nuts</option>
                    <option value="Dairy Products">Dairy Products</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Veg">Veg</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-2 font-bold uppercase tracking-wider">Target Goals</label>
                  <div className="grid grid-cols-2 gap-2 bg-[#2a140f] border border-[#43211a] p-3 rounded-2xl">
                    {goalOptions.map(g => (
                      <label key={g.value} className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer p-1 hover:bg-[#3d1f18] rounded transition">
                        <input
                          type="checkbox"
                          checked={selectedGoals.includes(g.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedGoals([...selectedGoals, g.value]);
                            } else {
                              setSelectedGoals(selectedGoals.filter(v => v !== g.value));
                            }
                          }}
                          className="rounded border-[#43211a] text-blue-500 bg-[#1d0b08] focus:ring-0"
                        />
                        <span>{g.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-2 font-bold uppercase tracking-wider">Meal Association</label>
                  <div className="grid grid-cols-2 gap-2 bg-[#2a140f] border border-[#43211a] p-3 rounded-2xl">
                    {mealTypeOptions.map(m => (
                      <label key={m.value} className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer p-1 hover:bg-[#3d1f18] rounded transition">
                        <input
                          type="checkbox"
                          checked={selectedMealTypes.includes(m.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedMealTypes([...selectedMealTypes, m.value]);
                            } else {
                              setSelectedMealTypes(selectedMealTypes.filter(v => v !== m.value));
                            }
                          }}
                          className="rounded border-[#43211a] text-blue-500 bg-[#1d0b08] focus:ring-0"
                        />
                        <span>{m.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Calories (kcal)</label>
                    <input
                      type="number"
                      value={calories}
                      onChange={(e) => setCalories(Number(e.target.value))}
                      className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Protein (g)</label>
                    <input
                      type="number"
                      value={protein}
                      onChange={(e) => setProtein(Number(e.target.value))}
                      className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Carbohydrates (g)</label>
                    <input
                      type="number"
                      value={carbs}
                      onChange={(e) => setCarbs(Number(e.target.value))}
                      className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Fat (g)</label>
                    <input
                      type="number"
                      value={fat}
                      onChange={(e) => setFat(Number(e.target.value))}
                      className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-1">Image URL (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. https://example.com/image.jpg"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                  />
                </div>

                <button
                  onClick={submitAddFood}
                  className="w-full bg-blue-500 hover:bg-blue-600 py-3 rounded-2xl text-sm font-semibold transition-all duration-300 text-white mt-4"
                >
                  Save Food Item
                </button>
              </div>
            </div>
          </div>
        )}

        {/* EDIT FOOD MODAL */}
        {showEditModal && selectedFood && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-[#1d0b08] border border-[#3d1e18] rounded-3xl p-6 w-[400px]">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold">Edit Food Item</h2>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Food Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                  >
                    <option value="Beverages">Beverages</option>
                    <option value="Grains">Grains</option>
                    <option value="Protein">Protein</option>
                    <option value="Vegetables">Vegetables</option>
                    <option value="Fruits">Fruits</option>
                    <option value="Nuts">Nuts</option>
                    <option value="Dairy Products">Dairy Products</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Veg">Veg</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-2 font-bold uppercase tracking-wider">Target Goals</label>
                  <div className="grid grid-cols-2 gap-2 bg-[#2a140f] border border-[#43211a] p-3 rounded-2xl">
                    {goalOptions.map(g => (
                      <label key={g.value} className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer p-1 hover:bg-[#3d1f18] rounded transition">
                        <input
                          type="checkbox"
                          checked={selectedGoals.includes(g.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedGoals([...selectedGoals, g.value]);
                            } else {
                              setSelectedGoals(selectedGoals.filter(v => v !== g.value));
                            }
                          }}
                          className="rounded border-[#43211a] text-blue-500 bg-[#1d0b08] focus:ring-0"
                        />
                        <span>{g.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-2 font-bold uppercase tracking-wider">Meal Association</label>
                  <div className="grid grid-cols-2 gap-2 bg-[#2a140f] border border-[#43211a] p-3 rounded-2xl">
                    {mealTypeOptions.map(m => (
                      <label key={m.value} className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer p-1 hover:bg-[#3d1f18] rounded transition">
                        <input
                          type="checkbox"
                          checked={selectedMealTypes.includes(m.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedMealTypes([...selectedMealTypes, m.value]);
                            } else {
                              setSelectedMealTypes(selectedMealTypes.filter(v => v !== m.value));
                            }
                          }}
                          className="rounded border-[#43211a] text-blue-500 bg-[#1d0b08] focus:ring-0"
                        />
                        <span>{m.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Calories (kcal)</label>
                    <input
                      type="number"
                      value={calories}
                      onChange={(e) => setCalories(Number(e.target.value))}
                      className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Protein (g)</label>
                    <input
                      type="number"
                      value={protein}
                      onChange={(e) => setProtein(Number(e.target.value))}
                      className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Carbohydrates (g)</label>
                    <input
                      type="number"
                      value={carbs}
                      onChange={(e) => setCarbs(Number(e.target.value))}
                      className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Fat (g)</label>
                    <input
                      type="number"
                      value={fat}
                      onChange={(e) => setFat(Number(e.target.value))}
                      className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-1">Image URL (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. https://example.com/image.jpg"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full bg-[#2a140f] border border-[#43211a] rounded-2xl px-4 py-2.5 text-sm outline-none text-white focus:border-blue-500"
                  />
                </div>

                <button
                  onClick={submitEditFood}
                  className="w-full bg-blue-500 hover:bg-blue-600 py-3 rounded-2xl text-sm font-semibold transition-all duration-300 text-white mt-4"
                >
                  Update Food Item
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default FoodDatabase;