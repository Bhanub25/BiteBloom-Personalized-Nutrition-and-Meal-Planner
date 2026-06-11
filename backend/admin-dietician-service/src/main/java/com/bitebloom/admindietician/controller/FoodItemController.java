package com.bitebloom.admindietician.controller;

import com.bitebloom.admindietician.entity.FoodItem;
import com.bitebloom.admindietician.repository.FoodItemRepository;
import com.bitebloom.admindietician.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/foods")
@RequiredArgsConstructor
public class FoodItemController {

    private final FoodItemRepository foodItemRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<FoodItem>>> getAllFoods() {
        List<FoodItem> list = foodItemRepository.findAll();
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<FoodItem>> createFood(@RequestBody FoodItem food) {
        FoodItem saved = foodItemRepository.save(food);
        return ResponseEntity.ok(ApiResponse.success("Food item created", saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<FoodItem>> updateFood(@PathVariable String id, @RequestBody FoodItem foodDetails) {
        FoodItem food = foodItemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Food item not found: " + id));
        
        food.setName(foodDetails.getName());
        food.setCategory(foodDetails.getCategory());
        food.setCalories(foodDetails.getCalories());
        food.setProtein(foodDetails.getProtein());
        food.setCarbs(foodDetails.getCarbs());
        food.setFat(foodDetails.getFat());
        food.setImageUrl(foodDetails.getImageUrl());
        food.setGoals(foodDetails.getGoals());
        food.setMealTypes(foodDetails.getMealTypes());
        
        FoodItem updated = foodItemRepository.save(food);
        return ResponseEntity.ok(ApiResponse.success("Food item updated", updated));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteFood(@PathVariable String id) {
        foodItemRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Food item deleted", null));
    }
}
