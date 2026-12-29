package com.geovision.backend.problem.service;

import com.geovision.backend.problem.dto.ProblemSaveDTO;
import com.geovision.backend.problem.vo.ProblemVO;

import java.util.List;

public interface GeometryProblemService {

    Long createProblem(ProblemSaveDTO dto);

    List<ProblemVO> listProblems();

    ProblemVO getProblemById(Long id);

    Boolean updateProblem(Long id, ProblemSaveDTO dto);

    Boolean deleteProblem(Long id);
}