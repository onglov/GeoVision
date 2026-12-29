package com.geovision.backend.problem.vo;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ProblemVO {

    private Long id;

    private String title;

    private String description;

    private Object boxSize;

    private Object operations;

    private Integer surfaceArea;

    private Integer removedCount;

    private Integer remainingCount;

    private Integer isTemplate;

    private String visibility;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;
}