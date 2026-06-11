export function getFoodImage(name = "", category = "") {
  const n = name.toLowerCase();
  const cat = category.toLowerCase();
  
  if (n.includes("chicken")) {
    return "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=400"; // Grilled chicken breast
  }
  if (n.includes("salmon") || n.includes("salmon fillet")) {
    return "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?q=80&w=400"; // Salmon
  }
  if (n.includes("egg")) {
    return "https://images.unsplash.com/photo-1506084868230-bb9d95c24759?q=80&w=400"; // Hard boiled eggs
  }
  if (n.includes("tofu")) {
    return "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400"; // Tofu bowl
  }
  if (n.includes("yogurt") || n.includes("greek yogurt")) {
    return "https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=400"; // Greek yogurt
  }
  if (n.includes("white fish") || n.includes("cod") || n.includes("fish")) {
    return "https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?q=80&w=400"; // White fish
  }
  if (n.includes("cottage cheese") || n.includes("cheese")) {
    return "https://images.unsplash.com/photo-1552763484-5d9c27f909a4?q=80&w=400"; // Cottage cheese / cheese
  }
  if (n.includes("steak") || n.includes("sirloin") || n.includes("beef")) {
    return "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?q=80&w=400"; // Steak
  }
  if (n.includes("lentil") || n.includes("soup")) {
    return "https://images.unsplash.com/photo-1547592165-e1d17fed6006?q=80&w=400"; // Lentil soup / soup
  }
  if (n.includes("whey") || n.includes("shake") || n.includes("smoothie")) {
    return "https://images.unsplash.com/photo-1553530666-ba11a7da3888?q=80&w=400"; // Protein shake / smoothie
  }
  
  // Grains
  if (n.includes("oatmeal") || n.includes("oats") || n.includes("porridge")) {
    return "https://images.unsplash.com/photo-1517673400267-0251440c45dc?q=80&w=400"; // Oatmeal
  }
  if (n.includes("brown rice") || n.includes("rice")) {
    return "https://images.unsplash.com/photo-1591814468924-caf88d1232e1?q=80&w=400"; // Brown rice
  }
  if (n.includes("quinoa")) {
    return "https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=400"; // Quinoa
  }
  if (n.includes("toast") || n.includes("bread")) {
    return "https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=400"; // Toast
  }
  if (n.includes("potato") || n.includes("sweet potato")) {
    return "https://images.unsplash.com/photo-1596097569719-74d1a5857f8b?q=80&w=400"; // Sweet potato
  }
  if (n.includes("barley") || n.includes("buckwheat") || n.includes("groats")) {
    return "https://images.unsplash.com/photo-1574316071802-0d684efa7bf5?q=80&w=400"; // Barley / buckwheat grains
  }
  
  // Beverages
  if (n.includes("matcha") || n.includes("green tea") || n.includes("tea")) {
    return "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?q=80&w=400"; // Matcha / tea
  }
  if (n.includes("coffee") || n.includes("cold brew")) {
    return "https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=400"; // Coffee
  }
  if (n.includes("coconut") || n.includes("coconut water")) {
    return "https://images.unsplash.com/photo-1544787219-7f47ccb76574?q=80&w=400"; // Coconut water
  }
  if (n.includes("lemon") || n.includes("lemon water")) {
    return "https://images.unsplash.com/photo-1517093602195-b40af9688b46?q=80&w=400"; // Lemon ginger water
  }
  if (n.includes("orange juice") || n.includes("juice")) {
    return "https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?q=80&w=400"; // Orange juice
  }
  if (n.includes("kombucha")) {
    return "https://images.unsplash.com/photo-1595981267035-7b04ca84a82d?q=80&w=400"; // Kombucha
  }

  // Fallback category matching
  if (cat.includes("protein")) {
    return "https://images.unsplash.com/photo-1532550907401-a500c9a57435?q=80&w=400"; // generic meat/protein
  }
  if (cat.includes("grains")) {
    return "https://images.unsplash.com/photo-1574316071802-0d684efa7bf5?q=80&w=400"; // grains
  }
  if (cat.includes("beverages")) {
    return "https://images.unsplash.com/photo-1544787219-7f47ccb76574?q=80&w=400"; // beverage
  }
  if (cat.includes("breakfast")) {
    return "https://images.unsplash.com/photo-1517673400267-0251440c45dc?q=80&w=400";
  }
  if (cat.includes("lunch")) {
    return "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400";
  }
  if (cat.includes("dinner")) {
    return "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?q=80&w=400";
  }

  return "https://images.unsplash.com/photo-1505253758473-96b7015fcd40?q=80&w=400"; // default healthy salad bowl
}
