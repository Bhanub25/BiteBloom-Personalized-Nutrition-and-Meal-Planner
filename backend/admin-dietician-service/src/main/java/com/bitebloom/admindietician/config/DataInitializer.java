package com.bitebloom.admindietician.config;

import com.bitebloom.admindietician.entity.Admin;
import com.bitebloom.admindietician.entity.Dietician;
import com.bitebloom.admindietician.entity.Report;
import com.bitebloom.admindietician.entity.FoodItem;
import com.bitebloom.admindietician.entity.AdminGoal;
import com.bitebloom.admindietician.repository.AdminRepository;
import com.bitebloom.admindietician.repository.DieticianRepository;
import com.bitebloom.admindietician.repository.ReportRepository;
import com.bitebloom.admindietician.repository.FoodItemRepository;
import com.bitebloom.admindietician.repository.AdminGoalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.Arrays;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final AdminRepository adminRepository;
    private final DieticianRepository dieticianRepository;
    private final ReportRepository reportRepository;
    private final FoodItemRepository foodItemRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminGoalRepository adminGoalRepository;

    @Override
    public void run(String... args) {
        if (!adminRepository.existsByEmail("admin@adminbitebloom.com")) {
            adminRepository.save(Admin.builder()
                    .name("System Admin")
                    .email("admin@adminbitebloom.com")
                    .password(passwordEncoder.encode("admin123"))
                    .role("ROLE_ADMIN")
                    .active(true)
                    .build());
        }

        if (!dieticianRepository.existsByEmail("sarah@dieticianbitebloom.com")) {
            dieticianRepository.save(Dietician.builder()
                    .name("Sarah Johnson")
                    .email("sarah@dieticianbitebloom.com")
                    .password(passwordEncoder.encode("diet123"))
                    .specialty("Weight Management")
                    .clients(12)
                    .status("Active")
                    .role("ROLE_DIETICIAN")
                    .active(true)
                    .build());
        }

        if (reportRepository.count() == 0) {
            reportRepository.save(Report.builder()
                    .title("Monthly User Activity")
                    .category("Analytics")
                    .size("1.2 MB")
                    .generatedBy("System")
                    .downloads(45)
                    .status("Published")
                    .build());
        }

        // Seed or update default foods with image URLs
        saveOrUpdateFood("Grilled Chicken Breast (200g)", 330, 62.0, 0.0, 7.0, "Protein", "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=400");
        saveOrUpdateFood("Pan-Seared Salmon Fillet (150g)", 310, 34.0, 0.0, 19.0, "Protein", "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?q=80&w=400");
        saveOrUpdateFood("Hard Boiled Eggs (Large, 2 units)", 155, 13.0, 1.1, 11.0, "Protein", "https://images.unsplash.com/photo-1506084868230-bb9d95c24759?q=80&w=400");
        saveOrUpdateFood("Organic Tofu Block (150g)", 145, 16.0, 3.0, 8.0, "Protein", "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400");
        saveOrUpdateFood("Greek Yogurt (0% Fat Plain, 200g)", 120, 20.0, 6.0, 0.0, "Protein", "https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=400");
        saveOrUpdateFood("Steamed White Fish (Cod, 180g)", 150, 32.0, 0.0, 1.5, "Protein", "https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?q=80&w=400");
        saveOrUpdateFood("Cottage Cheese (Low Fat, 150g)", 120, 16.0, 5.0, 3.0, "Protein", "https://images.unsplash.com/photo-1552763484-5d9c27f909a4?q=80&w=400");
        saveOrUpdateFood("Grilled Sirloin Steak (150g)", 280, 36.0, 0.0, 14.0, "Protein", "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?q=80&w=400");
        saveOrUpdateFood("Lentil Soup Bowl (250ml)", 165, 12.0, 24.0, 1.5, "Protein", "https://images.unsplash.com/photo-1547592165-e1d17fed6006?q=80&w=400");
        saveOrUpdateFood("Whey Protein Isolate Shake (30g)", 115, 25.0, 1.5, 0.5, "Protein", "https://images.unsplash.com/photo-1553530666-ba11a7da3888?q=80&w=400");

        // Seed Grains (8 premium items)
        saveOrUpdateFood("Steel-cut Oatmeal (150g cooked)", 220, 8.0, 38.0, 3.5, "Grains", "https://images.unsplash.com/photo-1517673400267-0251440c45dc?q=80&w=400");
        saveOrUpdateFood("Brown Rice (Organic, 1 cup cooked)", 215, 5.0, 45.0, 1.8, "Grains", "https://images.unsplash.com/photo-1591814468924-caf88d1232e1?q=80&w=400");
        saveOrUpdateFood("Quinoa Salad Base (1 cup cooked)", 222, 8.1, 39.0, 3.6, "Grains", "https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=400");
        saveOrUpdateFood("Whole Wheat Toast (Sprouted, 2 slices)", 160, 7.0, 30.0, 2.0, "Grains", "https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=400");
        saveOrUpdateFood("Baked Sweet Potato (Medium, 150g)", 130, 2.5, 30.0, 0.2, "Grains", "https://images.unsplash.com/photo-1596097569719-74d1a5857f8b?q=80&w=400");
        saveOrUpdateFood("Rolled Oats with Cinnamon (50g dry)", 190, 6.5, 32.0, 3.0, "Grains", "https://images.unsplash.com/photo-1517673400267-0251440c45dc?q=80&w=400");
        saveOrUpdateFood("Buckwheat Groats (1 cup cooked)", 155, 5.6, 33.0, 1.0, "Grains", "https://images.unsplash.com/photo-1574316071802-0d684efa7bf5?q=80&w=400");
        saveOrUpdateFood("Whole Grain Barley (1 cup cooked)", 193, 3.5, 44.0, 0.7, "Grains", "https://images.unsplash.com/photo-1574316071802-0d684efa7bf5?q=80&w=400");

        // Seed Beverages (8 premium items)
        saveOrUpdateFood("Matcha Green Tea Latte (250ml)", 80, 2.0, 12.0, 3.0, "Beverages", "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?q=80&w=400");
        saveOrUpdateFood("Coconut Water (Pure, 300ml)", 60, 0.5, 15.0, 0.0, "Beverages", "https://images.unsplash.com/photo-1544787219-7f47ccb76574?q=80&w=400");
        saveOrUpdateFood("Almond Milk (Unsweetened, 250ml)", 30, 1.0, 1.0, 2.5, "Beverages", "https://images.unsplash.com/photo-1544787219-7f47ccb76574?q=80&w=400");
        saveOrUpdateFood("Fresh Lemon Ginger Water (300ml)", 8, 0.2, 2.0, 0.0, "Beverages", "https://images.unsplash.com/photo-1517093602195-b40af9688b46?q=80&w=400");
        saveOrUpdateFood("Cold Brew Coffee with Oat Milk (300ml)", 95, 1.5, 16.0, 3.0, "Beverages", "https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=400");
        saveOrUpdateFood("Hibiscus Herbal Iced Tea (250ml)", 5, 0.0, 1.0, 0.0, "Beverages", "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?q=80&w=400");
        saveOrUpdateFood("Freshly Squeezed Orange Juice (200ml)", 90, 1.5, 21.0, 0.2, "Beverages", "https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?q=80&w=400");
        saveOrUpdateFood("Kombucha Ginger Lemon (250ml)", 35, 0.0, 8.0, 0.0, "Beverages", "https://images.unsplash.com/photo-1595981267035-7b04ca84a82d?q=80&w=400");

        // Seed default goals
        saveOrUpdateDefaultGoal(
                "weight-loss",
                "Weight Loss",
                "Personalized meal schedules and nutrition guidance.",
                "Designed for individuals looking to shed excess fat and build sustainable eating habits. Focuses on calorie control, protein retention, and high-fiber foods to support metabolic health.",
                "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1200&auto=format&fit=crop",
                "bg-orange-500",
                "text-orange-300",
                Arrays.asList(
                        "Calorie deficit plan (approx. 500 kcal deficit)",
                        "High-fiber & complex carbohydrates to maintain satiety",
                        "Lean protein focus to preserve lean muscle mass",
                        "Mindful portion control guidelines",
                        "Hydration tracking target: 2.5L+ daily"
                )
        );

        saveOrUpdateDefaultGoal(
                "muscle-gain",
                "Muscle Gain",
                "Personalized meal schedules and nutrition guidance.",
                "Perfect for athletes and fitness enthusiasts looking to gain lean muscle mass. Combines a clean calorie surplus with optimized protein distribution across meals.",
                "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1200&auto=format&fit=crop",
                "bg-green-500",
                "text-green-300",
                Arrays.asList(
                        "Caloric surplus plan (approx. 300-500 kcal surplus)",
                        "High protein intake (1.6g - 2.2g per kg of bodyweight)",
                        "Pre and post-workout nutritional timing",
                        "Dense amino acid profiles and creatine-rich foods",
                        "Essential healthy fats for hormone regulation"
                )
        );

        saveOrUpdateDefaultGoal(
                "keto-diet",
                "Keto Diet",
                "Personalized meal schedules and nutrition guidance.",
                "A high-fat, low-carbohydrate nutritional plan designed to transition your body into ketosis, burning fats for energy instead of carbohydrates.",
                "https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=1200&auto=format&fit=crop",
                "bg-yellow-600",
                "text-yellow-300",
                Arrays.asList(
                        "Ultra-low carbohydrates (< 5% of daily calories)",
                        "Premium healthy fats (avocado, olive oil, nuts, seeds)",
                        "Moderate protein distribution to protect muscle",
                        "Enhanced ketosis support & electrolyte guidelines",
                        "Perfect for insulin sensitivity management"
                )
        );

        saveOrUpdateDefaultGoal(
                "vegan-plan",
                "Vegan Plan",
                "Personalized meal schedules and nutrition guidance.",
                "A fully plant-based nutritional plan focusing on whole grains, legumes, seeds, nuts, and fresh vegetables to provide clean, plant-powered energy.",
                "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1200&auto=format&fit=crop",
                "bg-emerald-500",
                "text-emerald-300",
                Arrays.asList(
                        "100% plant-based ingredients (zero animal products)",
                        "High micronutrient density and antioxidant levels",
                        "Sustainable plant-based proteins (lentils, tofu, tempeh)",
                        "Heart-healthy fats and soluble fibers",
                        "Improved digestive and cardiovascular health support"
                )
        );

        saveOrUpdateDefaultGoal(
                "diabetic-care",
                "Diabetic Care",
                "Personalized meal schedules and nutrition guidance.",
                "Tailored nutritional plan designed to keep blood glucose levels stable. Focuses on low glycemic index (GI) foods, lean proteins, and fiber.",
                "https://images.unsplash.com/photo-1498837167922-ddd27525d352?q=80&w=1200&auto=format&fit=crop",
                "bg-blue-500",
                "text-blue-300",
                Arrays.asList(
                        "Low glycemic index (GI) food selections",
                        "Blood sugar stabilization & glucose control",
                        "High soluble fiber to slow glucose absorption",
                        "Strictly controlled simple sugars and refined carbs",
                        "Portion control recommendations for carbohydrate tracking"
                )
        );

        saveOrUpdateDefaultGoal(
                "balanced-nutrition",
                "Balanced Nutrition",
                "Personalized meal schedules and nutrition guidance.",
                "The perfect maintenance plan for long-term health. Focuses on balanced macro distributions (carbohydrates, proteins, and fats) from high-quality sources.",
                "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1200&auto=format&fit=crop",
                "bg-purple-500",
                "text-purple-300",
                Arrays.asList(
                        "Balanced macro ratios (approx. 40% carbs, 30% protein, 30% fat)",
                        "Complete essential vitamins and minerals profile",
                        "Flexible and sustainable lifestyle guidelines",
                        "Mindful eating habits and long-term weight maintenance",
                        "Whole-food focused nutrition with minimal processing"
                )
        );
    }

    private void saveOrUpdateDefaultGoal(String id, String title, String subtitle, String description, String imageUrl, String categoryColor, String textColor, List<String> points) {
        var existing = adminGoalRepository.findById(id);
        if (existing.isPresent()) {
            AdminGoal goal = existing.get();
            goal.setTitle(title);
            goal.setSubtitle(subtitle);
            goal.setDescription(description);
            goal.setImageUrl(imageUrl);
            goal.setCategoryColor(categoryColor);
            goal.setTextColor(textColor);
            goal.setPoints(points);
            goal.setDefault(true); // set isDefault to true
            adminGoalRepository.save(goal);
        } else {
            adminGoalRepository.save(AdminGoal.builder()
                    .id(id)
                    .title(title)
                    .subtitle(subtitle)
                    .description(description)
                    .imageUrl(imageUrl)
                    .categoryColor(categoryColor)
                    .textColor(textColor)
                    .points(points)
                    .isDefault(true)
                    .assignedTo("")
                    .createdAt(java.time.LocalDateTime.now())
                    .build());
        }
    }

    private void saveOrUpdateFood(String name, int calories, double protein, double carbs, double fat, String category, String imageUrl) {
        var existing = foodItemRepository.findAll().stream()
                .filter(f -> f.getName().equalsIgnoreCase(name))
                .findFirst();
        if (existing.isPresent()) {
            FoodItem food = existing.get();
            if (food.getImageUrl() == null || food.getImageUrl().isEmpty()) {
                food.setImageUrl(imageUrl);
                foodItemRepository.save(food);
            }
        } else {
            foodItemRepository.save(FoodItem.builder()
                    .name(name)
                    .calories(calories)
                    .protein(protein)
                    .carbs(carbs)
                    .fat(fat)
                    .category(category)
                    .imageUrl(imageUrl)
                    .build());
        }
    }
}
