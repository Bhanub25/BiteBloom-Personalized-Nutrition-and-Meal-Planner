export default function DietPlans() {
  return (
    <div className="min-h-screen bg-[#1a0d07] text-white px-6 py-16">

      {/* Title */}
      <div className="text-center mb-12">
        <p className="text-orange-400 font-medium">Personalized Plans</p>
        <h1 className="text-4xl font-bold mt-2">
          Choose Your <span className="text-orange-500">Diet Plan</span>
        </h1>
        <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
          Select a plan that matches your fitness goal and lifestyle.
        </p>
      </div>

      {/* Plans */}
      <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">

        {/* Plan 1 */}
        <div className="bg-[#2a140c] rounded-xl p-6 text-center shadow-lg hover:scale-105 transition">
          <h2 className="text-xl font-bold text-orange-400 mb-2">Weight Loss</h2>
          <p className="text-gray-400 text-sm mb-4">
            Low-calorie meals designed to help you burn fat safely.
          </p>
          <button className="bg-orange-500 px-4 py-2 rounded-full hover:bg-orange-600">
            Get Plan
          </button>
        </div>

        {/* Plan 2 */}
        <div className="bg-[#2a140c] rounded-xl p-6 text-center shadow-lg hover:scale-105 transition">
          <h2 className="text-xl font-bold text-orange-400 mb-2">Muscle Gain</h2>
          <p className="text-gray-400 text-sm mb-4">
            High-protein meals to support muscle growth and strength.
          </p>
          <button className="bg-orange-500 px-4 py-2 rounded-full hover:bg-orange-600">
            Get Plan
          </button>
        </div>

        {/* Plan 3 */}
        <div className="bg-[#2a140c] rounded-xl p-6 text-center shadow-lg hover:scale-105 transition">
          <h2 className="text-xl font-bold text-orange-400 mb-2">Balanced Diet</h2>
          <p className="text-gray-400 text-sm mb-4">
            Maintain a healthy lifestyle with balanced nutrition.
          </p>
          <button className="bg-orange-500 px-4 py-2 rounded-full hover:bg-orange-600">
            Get Plan
          </button>
        </div>

      </div>
    </div>
  );
}