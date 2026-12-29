package com.geovision.backend.problem.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("geometry_problem")
public class GeometryProblem {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private String title;

    private String description;

    private String boxSizeJson;

    private String operationsJson;

    private Integer surfaceArea;

    private Integer removedCount;

    private Integer remainingCount;

    private Integer isTemplate;

    private String visibility;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;

    @TableLogic
    private Integer deleted;
}