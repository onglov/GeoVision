CREATE DATABASE IF NOT EXISTS geovision CHARACTER SET utf8mb4;
USE geovision;

CREATE TABLE IF NOT EXISTS geometry_problem (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '题目ID',
  user_id BIGINT DEFAULT NULL COMMENT '创建用户ID，系统模板可为空',
  title VARCHAR(100) NOT NULL COMMENT '题目标题',
  description TEXT COMMENT '题目描述',

  box_size_json JSON NOT NULL COMMENT '立体尺寸，例如 {"x":5,"y":5,"z":5}',
  operations_json JSON NOT NULL COMMENT '几何操作数组 JSON',

  surface_area INT DEFAULT 0 COMMENT '最终表面积',
  removed_count INT DEFAULT 0 COMMENT '实际挖掉小方块数量',
  remaining_count INT DEFAULT 0 COMMENT '剩余小方块数量',

  is_template TINYINT DEFAULT 0 COMMENT '是否系统模板：0否，1是',
  visibility VARCHAR(20) DEFAULT 'private' COMMENT '可见性：private/public',

  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT DEFAULT 0 COMMENT '逻辑删除：0未删除，1已删除',

  INDEX idx_user_id (user_id),
  INDEX idx_is_template (is_template),
  INDEX idx_visibility (visibility)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='几何题目表';
