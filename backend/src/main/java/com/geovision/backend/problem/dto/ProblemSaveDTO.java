package com.geovision.backend.problem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProblemSaveDTO {

    @NotBlank(message = "题目标题不能为空")
    private String title;

    private String description;

    @NotNull(message = "立体尺寸不能为空")
    private Object boxSize;

    @NotNull(message = "几何操作不能为空")
    private Object operations;

    private Integer surfaceArea;

    private Integer removedCount;

    private Integer remainingCount;

    private String visibility;
}