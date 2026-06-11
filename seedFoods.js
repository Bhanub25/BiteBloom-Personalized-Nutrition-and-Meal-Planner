const { MongoClient } = require("mongodb");

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

async function run() {
  try {
    await client.connect();
    const db = client.db("dietdb");
    const foods = db.collection("foods");
    
    const docs = [
      {
        name: "Steamed Broccoli (1 cup)",
        calories: 40,
        protein: 3,
        carbs: 8,
        fat: 0.5,
        category: "Vegetables",
        imageUrl: "https://images.unsplash.com/photo-1583663848850-46af132dc08e?q=80&w=400",
        _class: "com.bitebloom.admindietician.entity.FoodItem"
      },
      {
        name: "Mixed Berries (1 cup)",
        calories: 80,
        protein: 1,
        carbs: 20,
        fat: 0,
        category: "Fruits",
        imageUrl: "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?q=80&w=400",
        _class: "com.bitebloom.admindietician.entity.FoodItem"
      },
      {
        name: "Raw Almonds (1 oz)",
        calories: 160,
        protein: 6,
        carbs: 6,
        fat: 14,
        category: "Nuts",
        imageUrl: "https://images.unsplash.com/photo-1508061253366-f7da158b6d46?q=80&w=400",
        _class: "com.bitebloom.admindietician.entity.FoodItem"
      },
      {
        name: "Plain Greek Yogurt (1 cup)",
        calories: 100,
        protein: 15,
        carbs: 6,
        fat: 2,
        category: "Dairy Products",
        imageUrl: "https://images.unsplash.com/photo-1571212515416-fba498bdc053?q=80&w=400",
        _class: "com.bitebloom.admindietician.entity.FoodItem"
      }
    ];

    const result = await foods.insertMany(docs);
    console.log(`${result.insertedCount} documents were inserted`);
  } finally {
    await client.close();
  }
}
run().catch(console.dir);
