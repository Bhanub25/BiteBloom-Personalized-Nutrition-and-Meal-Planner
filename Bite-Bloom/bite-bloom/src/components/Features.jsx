import React from "react";

const Features = () => {
  return (
    <section id="features" className="bg-[#1a0d07] text-white py-16 px-6">
      
      {/* Title */}
      <div className="text-center mb-12">
        <p className="text-orange-400 font-medium">Platform Features</p>
        <h1 className="text-4xl font-bold mt-2">
          Everything You Need to <span className="text-orange-500">Thrive</span>
        </h1>
        <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
          BITE BLOOM combines cutting-edge technology with real human expertise 
          to deliver a truly personalized nutrition experience.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
        {[
          { value: "50K+", label: "Active Users" },
          { value: "200+", label: "Certified Dieticians" },
          { value: "1M+", label: "Meals Planned" },
          { value: "98%", label: "Satisfaction Rate" },
        ].map((item, i) => (
          <div
            key={i}
            className="bg-[#2a140c] rounded-xl p-6 text-center shadow-md"
          >
            <h2 className="text-2xl font-bold text-orange-400">
              {item.value}
            </h2>
            <p className="text-gray-400 mt-2">{item.label}</p>
          </div>
        ))}
      </div>

      {/* Feature Cards */}
      <div className="grid md:grid-cols-3 gap-8">
        
        {/* Card 1 */}
        <div className="bg-[#2a140c] rounded-xl overflow-hidden shadow-lg">
          <img
            src="https://images.unsplash.com/photo-1546069901-eacef0df6022"
            alt="Meal Planner"
            className="h-48 w-full object-cover"
          />
          <div className="p-5">
            <h3 className="text-lg font-semibold">AI-Powered Meal Planner</h3>
            <p className="text-gray-400 mt-2 text-sm">
              Intelligent algorithm adapts meal plans based on your body metrics,
              goals, dietary restrictions, and preferences.
            </p>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-[#2a140c] rounded-xl overflow-hidden shadow-lg">
          <img
            src="https://images.unsplash.com/photo-1599058917765-a780eda07a3e"
            alt="Analytics"
            className="h-48 w-full object-cover"
          />
          <div className="p-5">
            <h3 className="text-lg font-semibold">Progress Analytics</h3>
            <p className="text-gray-400 mt-2 text-sm">
              Track calories, macros, weight, BMI, and progress using interactive
              dashboards.
            </p>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-[#2a140c] rounded-xl overflow-hidden shadow-lg">
          <img
            src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f"
            alt="Dietician"
            className="h-48 w-full object-cover"
          />
          <div className="p-5">
            <h3 className="text-lg font-semibold">Expert Dieticians</h3>
            <p className="text-gray-400 mt-2 text-sm">
              Connect with certified professionals who guide and adjust your plan
              weekly.
            </p>
          </div>
        </div>

      </div>
    </section>
  );
};

export default Features;