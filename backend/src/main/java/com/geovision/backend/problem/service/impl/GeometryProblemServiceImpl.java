package com.geovision.backend.problem.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.geovision.backend.problem.dto.ProblemSaveDTO;
import com.geovision.backend.problem.entity.GeometryProblem;
import com.geovision.backend.problem.mapper.GeometryProblemMapper;
import com.geovision.backend.problem.service.GeometryProblemService;
import com.geovision.backend.problem.vo.ProblemVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GeometryProblemServiceImpl implements GeometryProblemService {

    private final GeometryProblemMapper geometryProblemMapper;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public Long createProblem(ProblemSaveDTO dto) {
        GeometryProblem problem = new GeometryProblem();
        fillProblem(problem, dto);

        problem.setIsTemplate(0);
        if (problem.getVisibility() == null || problem.getVisibility().isBlank()) {
            problem.setVisibility("private");
        }

        geometryProblemMapper.insert(problem);
        return problem.getId();
    }

    @Override
    public List<ProblemVO> listProblems() {
        return geometryProblemMapper.selectList(null)
                .stream()
                .map(this::toVO)
                .toList();
    }

    @Override
    public ProblemVO getProblemById(Long id) {
        GeometryProblem problem = geometryProblemMapper.selectById(id);
        if (problem == null) {
            throw new RuntimeException("题目不存在");
        }
        return toVO(problem);
    }

    @Override
    public Boolean updateProblem(Long id, ProblemSaveDTO dto) {
        GeometryProblem problem = geometryProblemMapper.selectById(id);
        if (problem == null) {
            throw new RuntimeException("题目不存在");
        }

        fillProblem(problem, dto);
        geometryProblemMapper.updateById(problem);
        return true;
    }

    @Override
    public Boolean deleteProblem(Long id) {
        return geometryProblemMapper.deleteById(id) > 0;
    }

    private void fillProblem(GeometryProblem problem, ProblemSaveDTO dto) {
        problem.setTitle(dto.getTitle());
        problem.setDescription(dto.getDescription());
        problem.setSurfaceArea(dto.getSurfaceArea());
        problem.setRemovedCount(dto.getRemovedCount());
        problem.setRemainingCount(dto.getRemainingCount());
        problem.setVisibility(dto.getVisibility());

        try {
            problem.setBoxSizeJson(objectMapper.writeValueAsString(dto.getBoxSize()));
            problem.setOperationsJson(objectMapper.writeValueAsString(dto.getOperations()));
        } catch (JsonProcessingException e) {
            throw new RuntimeException("题目 JSON 转换失败");
        }
    }

    private ProblemVO toVO(GeometryProblem problem) {
        ProblemVO vo = new ProblemVO();
        vo.setId(problem.getId());
        vo.setTitle(problem.getTitle());
        vo.setDescription(problem.getDescription());
        vo.setSurfaceArea(problem.getSurfaceArea());
        vo.setRemovedCount(problem.getRemovedCount());
        vo.setRemainingCount(problem.getRemainingCount());
        vo.setIsTemplate(problem.getIsTemplate());
        vo.setVisibility(problem.getVisibility());
        vo.setCreateTime(problem.getCreateTime());
        vo.setUpdateTime(problem.getUpdateTime());

        try {
            vo.setBoxSize(objectMapper.readValue(problem.getBoxSizeJson(), Object.class));
            vo.setOperations(objectMapper.readValue(problem.getOperationsJson(), Object.class));
        } catch (JsonProcessingException e) {
            throw new RuntimeException("题目 JSON 解析失败");
        }

        return vo;
    }
}