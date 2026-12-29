package com.geovision.backend.problem.controller;

import com.geovision.backend.common.Result;
import com.geovision.backend.problem.dto.ProblemSaveDTO;
import com.geovision.backend.problem.service.GeometryProblemService;
import com.geovision.backend.problem.vo.ProblemVO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/problems")
@RequiredArgsConstructor
public class GeometryProblemController {

    private final GeometryProblemService geometryProblemService;

    @PostMapping
    public Result<Long> createProblem(@Valid @RequestBody ProblemSaveDTO dto) {
        return Result.success("保存成功", geometryProblemService.createProblem(dto));
    }

    @GetMapping
    public Result<List<ProblemVO>> listProblems() {
        return Result.success(geometryProblemService.listProblems());
    }

    @GetMapping("/{id}")
    public Result<ProblemVO> getProblem(@PathVariable Long id) {
        return Result.success(geometryProblemService.getProblemById(id));
    }

    @PutMapping("/{id}")
    public Result<Boolean> updateProblem(
            @PathVariable Long id,
            @Valid @RequestBody ProblemSaveDTO dto
    ) {
        return Result.success("更新成功", geometryProblemService.updateProblem(id, dto));
    }

    @DeleteMapping("/{id}")
    public Result<Boolean> deleteProblem(@PathVariable Long id) {
        return Result.success("删除成功", geometryProblemService.deleteProblem(id));
    }
}