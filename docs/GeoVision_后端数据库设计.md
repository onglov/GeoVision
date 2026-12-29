# GeoVision 后端数据库设计

> 本文记录早期设计，部分功能仅为规划。当前实现见 [项目首页](../README.md)，部署步骤见 [运行与打包说明](运行与打包说明.md)。

## 一、文档说明

本文档用于规划 **GeoVision 立体几何可视化学习平台** 后端数据库结构。GeoVision 当前前端已完成立体几何体素建模、几何操作编辑、题型模板、表面积计算、扫描讲解、本地保存、JSON 导入导出等功能。

后端第一版的主要目标不是 AI 识题，也不是小程序端，而是先提供稳定的数据持久化能力：用户注册登录、保存几何题目、查询题目列表与详情、编辑和删除题目、保存学习记录、收藏题目或加入错题。

---

## 二、数据库选型

| 项目 | 说明 |
|---|---|
| 数据库 | MySQL 8.x |
| 字符集 | utf8mb4 |
| 排序规则 | utf8mb4_general_ci |
| ORM 框架 | MyBatis-Plus |
| 主键策略 | BIGINT AUTO_INCREMENT |
| 删除策略 | 逻辑删除 deleted |
| 时间字段 | create_time、update_time |

建议数据库名：

```sql
CREATE DATABASE geovision DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
```

---

## 三、核心数据关系

```text
user 用户
  └── geometry_problem 几何题目
          ├── operations_json 几何操作配置
          ├── learning_record 学习记录
          └── problem_favorite 收藏 / 错题
```

其中最重要的是 `geometry_problem` 表。前端当前已经具备完整的题目 JSON 数据结构，因此第一版后端建议直接保存 `box_size_json` 和 `operations_json`，这样可以降低后端复杂度，同时保持和前端导入导出 JSON 的一致性。

---

## 四、表结构设计

## 4.1 用户表 user

### 表用途

用于保存平台用户信息，支持后续登录、保存题目、收藏题目、学习记录等功能。

### 建表 SQL

```sql
CREATE TABLE user (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',
  username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
  password VARCHAR(255) NOT NULL COMMENT '加密后的密码',
  nickname VARCHAR(50) DEFAULT NULL COMMENT '昵称',
  role VARCHAR(20) DEFAULT 'student' COMMENT '角色：student/admin',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT DEFAULT 0 COMMENT '逻辑删除：0未删除，1已删除'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';
```

### 字段说明

| 字段名 | 类型 | 是否必填 | 说明 |
|---|---|---|---|
| id | BIGINT | 是 | 用户主键 |
| username | VARCHAR(50) | 是 | 登录用户名，唯一 |
| password | VARCHAR(255) | 是 | 加密后的密码 |
| nickname | VARCHAR(50) | 否 | 用户昵称 |
| role | VARCHAR(20) | 是 | student/admin |
| create_time | DATETIME | 是 | 创建时间 |
| update_time | DATETIME | 是 | 更新时间 |
| deleted | TINYINT | 是 | 逻辑删除 |

---

## 4.2 几何题目表 geometry_problem

### 表用途

保存一道完整的立体几何题目，包括题目标题、描述、立体尺寸、几何操作、表面积结果等。这是 GeoVision 后端第一版最核心的表。

### 建表 SQL

```sql
CREATE TABLE geometry_problem (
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
```

### 字段说明

| 字段名 | 类型 | 是否必填 | 说明 |
|---|---|---|---|
| id | BIGINT | 是 | 题目 ID |
| user_id | BIGINT | 否 | 创建者 ID |
| title | VARCHAR(100) | 是 | 题目标题 |
| description | TEXT | 否 | 题目描述 |
| box_size_json | JSON | 是 | 立体尺寸 |
| operations_json | JSON | 是 | 几何操作数组 |
| surface_area | INT | 否 | 表面积 |
| removed_count | INT | 否 | 实际挖掉小方块数量 |
| remaining_count | INT | 否 | 剩余小方块数量 |
| is_template | TINYINT | 是 | 是否系统模板 |
| visibility | VARCHAR(20) | 是 | private/public |
| create_time | DATETIME | 是 | 创建时间 |
| update_time | DATETIME | 是 | 更新时间 |
| deleted | TINYINT | 是 | 逻辑删除 |

### box_size_json 示例

```json
{
  "x": 5,
  "y": 5,
  "z": 5
}
```

### operations_json 示例

```json
[
  {
    "id": "op-through-hole-001",
    "type": "through_hole",
    "label": "1×1×5 贯穿孔",
    "color": "#f97316",
    "enabled": true,
    "params": {
      "axis": "x",
      "crossSectionSize": [1, 1],
      "crossSectionStart": [2, 2]
    }
  },
  {
    "id": "op-blind-hole-001",
    "type": "blind_hole",
    "label": "2×1×3 非贯穿孔",
    "color": "#0ea5e9",
    "enabled": true,
    "params": {
      "axis": "z",
      "entryFace": "min",
      "depth": 3,
      "crossSectionSize": [2, 1],
      "crossSectionStart": [1, 2]
    }
  },
  {
    "id": "op-remove-box-001",
    "type": "remove_box",
    "label": "切去 2×2×2 小块",
    "color": "#22c55e",
    "enabled": true,
    "params": {
      "start": [0, 0, 0],
      "size": [2, 2, 2]
    }
  }
]
```

### 设计说明

第一版建议直接使用 `operations_json` 保存完整几何操作，不单独拆表。原因是：前端已经使用 JSON 数据结构；导入导出题目时天然就是 JSON；后端第一版不需要对单个操作做复杂查询；可以降低开发难度。后续如果需要统计不同操作类型，再拆分为 `geometry_operation` 表。

---

## 4.3 几何操作表 geometry_operation（预留表）

### 表用途

该表第一版可以暂时不使用。如果后续需要单独统计、排序、查询几何操作，可以启用该表。

### 建表 SQL

```sql
CREATE TABLE geometry_operation (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '操作ID',
  problem_id BIGINT NOT NULL COMMENT '题目ID',
  operation_type VARCHAR(50) NOT NULL COMMENT '操作类型：through_hole/blind_hole/remove_box',
  label VARCHAR(100) DEFAULT NULL COMMENT '操作名称',
  color VARCHAR(20) DEFAULT NULL COMMENT '操作颜色',
  params_json JSON NOT NULL COMMENT '操作参数JSON',
  sort_order INT DEFAULT 0 COMMENT '排序',
  enabled TINYINT DEFAULT 1 COMMENT '是否启用：0否，1是',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  deleted TINYINT DEFAULT 0 COMMENT '逻辑删除：0未删除，1已删除',

  INDEX idx_problem_id (problem_id),
  INDEX idx_operation_type (operation_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='几何操作表';
```

### 使用建议

第一版不建议前端和后端直接使用该表。先让 `geometry_problem.operations_json` 承担保存几何操作的职责。

---

## 4.4 学习记录表 learning_record

### 表用途

记录用户学习行为，例如打开题目、开始扫描、完成扫描、完成学习等。

### 建表 SQL

```sql
CREATE TABLE learning_record (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '记录ID',
  user_id BIGINT NOT NULL COMMENT '用户ID',
  problem_id BIGINT NOT NULL COMMENT '题目ID',
  action_type VARCHAR(50) NOT NULL COMMENT '学习行为：view/scan/start/finish',
  duration_seconds INT DEFAULT 0 COMMENT '学习时长，单位秒',
  scan_mode VARCHAR(50) DEFAULT NULL COMMENT '扫描模式：quick_summary/counted_only/full_scan',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  INDEX idx_user_id (user_id),
  INDEX idx_problem_id (problem_id),
  INDEX idx_action_type (action_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='学习记录表';
```

### action_type 建议值

| 值 | 含义 |
|---|---|
| view | 查看题目 |
| start | 开始学习 |
| scan | 使用表面积扫描 |
| finish | 完成学习 |
| export | 导出题目 |
| import | 导入题目 |

---

## 4.5 收藏 / 错题表 problem_favorite

### 表用途

用于保存用户收藏题目或加入错题本的记录。

### 建表 SQL

```sql
CREATE TABLE problem_favorite (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT 'ID',
  user_id BIGINT NOT NULL COMMENT '用户ID',
  problem_id BIGINT NOT NULL COMMENT '题目ID',
  type VARCHAR(20) NOT NULL COMMENT '类型：favorite/wrong',
  note TEXT COMMENT '备注',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  UNIQUE KEY uk_user_problem_type (user_id, problem_id, type),
  INDEX idx_user_id (user_id),
  INDEX idx_problem_id (problem_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收藏错题表';
```

### type 字段说明

| 值 | 含义 |
|---|---|
| favorite | 收藏 |
| wrong | 错题 |

---

## 五、第一版推荐使用的表

第一版后端实际使用这四张表即可：

```text
user
geometry_problem
learning_record
problem_favorite
```

`geometry_operation` 可以先创建但不使用，也可以暂时不创建。

---

## 六、后端实体类建议

后端可以建立以下实体类：

```text
User
GeometryProblem
LearningRecord
ProblemFavorite
```

如果后续启用操作拆表，再增加：

```text
GeometryOperation
```

---

## 七、operations_json 字段设计重点

GeoVision 的核心复杂度在几何操作上。第一版后端不要尝试理解所有操作细节，只需要把前端传来的 `operations` 数组保存起来。

后端只做基础校验：

1. operations 必须是数组。
2. operation.type 必须属于 through_hole、blind_hole、remove_box。
3. enabled 必须是布尔值。
4. params 不能为空。
5. title 不能为空。
6. boxSize 的 x/y/z 必须是正整数。

表面积计算第一版可以由前端负责，后端只保存前端计算结果：

```text
surface_area
removed_count
remaining_count
```

后续如果需要防止数据被篡改，可以在后端重新实现体素计算逻辑。

---

## 八、后续扩展方向

后端数据库后续可以继续扩展：

1. 题目标签表 problem_tag。
2. 题目分类表 problem_category。
3. AI 识题任务表 ai_parse_task。
4. 用户学习报告表 learning_report。
5. 题目评论表 problem_comment。
6. 小程序用户绑定表 wx_user。
7. 题目分享表 problem_share。

第一版暂时不做这些，避免开发复杂度过高。

---

## 九、建表顺序建议

建议按以下顺序建表：

```sql
user
geometry_problem
learning_record
problem_favorite
geometry_operation
```

其中 `geometry_operation` 为预留表，可以最后建或暂不建。
