package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "foods")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FoodItem {

    @Id
    private String id;

    private String name;
    private int calories;
    private double protein;
    private double carbs;
    private double fat;
    private String category; // "Breakfast", "Lunch", "Dinner", "Snacks", "Fruits", "Protein", "Beverages"
    private String imageUrl;

    @Builder.Default
    private java.util.List<String> goals = new java.util.ArrayList<>();

    @Builder.Default
    private java.util.List<String> mealTypes = new java.util.ArrayList<>();
}
