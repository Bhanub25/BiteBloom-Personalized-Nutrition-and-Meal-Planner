import { useState, useEffect } from "react";
import { getDieticians } from "../services/api";

export default function Dieticians() {
  const [dieticians, setDieticians] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDieticians = async () => {
      try {
        const data = await getDieticians();
        setDieticians(data || []);
      } catch (err) {
        console.error("Failed to fetch dieticians", err);
      } finally {
        setLoading(false);
      }
    };
    fetchDieticians();
  }, []);

  return (
    <div className="min-h-screen bg-[#1a0d07] text-white px-6 py-16" id="dieticians">

      {/* Title */}
      <div className="text-center mb-12">
        <p className="text-orange-400 font-medium">Expert Guidance</p>
        <h1 className="text-4xl font-bold mt-2">
          Meet Our <span className="text-orange-500">Dieticians</span>
        </h1>
        <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
          Certified professionals ready to guide your nutrition journey.
        </p>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="text-center py-10">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading dieticians...</p>
        </div>
      ) : dieticians.length === 0 ? (
        <div className="text-center py-10 bg-[#2a140c] rounded-xl max-w-xl mx-auto border border-[#3d1e18]">
          <p className="text-gray-400">No dieticians available at the moment.</p>
        </div>
      ) : (
        /* Dieticians Cards */
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {dieticians.map((dietician) => (
            <div key={dietician.id} className="bg-[#2a140c] rounded-xl overflow-hidden shadow-lg text-center flex flex-col justify-between">
              <div>
                <img
                  src={dietician.imageUrl || "https://images.unsplash.com/photo-1607746882042-944635dfe10e"}
                  alt={dietician.name || dietician.username}
                  className="h-56 w-full object-cover"
                />
                <div className="p-5">
                  <h3 className="text-lg font-semibold">{dietician.name || dietician.username}</h3>
                  <p className="text-gray-400 text-sm mt-2">
                    {dietician.specialty ? `Specialist in ${dietician.specialty}` : "Expert Clinical Nutritionist"}
                  </p>
                  {dietician.experience && (
                    <p className="text-orange-400 text-xs mt-1 font-semibold">{dietician.experience} years experience</p>
                  )}
                </div>
              </div>
              <div className="p-5 pt-0">
                <button className="w-full bg-orange-500 px-4 py-2 rounded-full hover:bg-orange-600 transition shadow-md shadow-orange-500/20 active:scale-[0.98]">
                  Book Consultation
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}