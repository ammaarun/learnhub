package com.learnhub.gamification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "achievements")
public class Achievement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String code;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "icon_name", length = 64)
    private String iconName;

    @Column(name = "xp_reward", nullable = false)
    private int xpReward = 50;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public Achievement() {
    }

    public Achievement(String code, String title, String description, String iconName, int xpReward) {
        this.code = code;
        this.title = title;
        this.description = description;
        this.iconName = iconName;
        this.xpReward = xpReward;
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getIconName() { return iconName; }
    public int getXpReward() { return xpReward; }
    public Instant getCreatedAt() { return createdAt; }
}
