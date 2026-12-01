MySQL 初始化脚本（MySQL 8.4+）

文件：
  init/01-init-biz-schema.sql -> 创建并选择 insurance_biz，初始化业务表及演示数据。
  init/02-init-agent-schema.sql -> 创建并选择 insurance_agent，初始化会话及父知识块表。

使用：
  在 Navicat 的 MySQL 连接中，使用“运行 SQL 文件”依次执行这两份脚本。
  执行账号需要创建数据库、表、索引及写入数据的权限。
  两份脚本均含 CREATE DATABASE 和 USE，不会清空已有数据库。
  适用于新建数据库；CREATE TABLE IF NOT EXISTS 不会升级已有表结构。
  重复运行会跳过已存在的表，并按脚本中的冲突策略处理种子数据。

转换说明：
  1. 合并 PostgreSQL 各次迁移为最终建表结构；父表先创建，索引并入建表语句。
  2. BIGSERIAL -> BIGINT AUTO_INCREMENT。显式插入种子 ID 后 MySQL 自动推进计数器。
  3. UUID -> CHAR(36)，保留 UUID 字符串；MySQL 不再自动验证 UUID 格式。
  4. JSONB -> JSON；TEXT[]、UUID[] -> JSON 数组，空数组默认值为 JSON_ARRAY()。
  5. TIMESTAMP WITH TIME ZONE -> DATETIME(6)，按 UTC 约定存取；会话时区设为 +00:00。
     DATETIME 本身不自动转换带时区输入，应用端必须统一转换为 UTC。
     updated_at 保留原脚本语义，没有额外增加 ON UPDATE。
  6. PostgreSQL 内联 REFERENCES 改为真正的 InnoDB FOREIGN KEY，保留级联删除。
  7. 保留全部 CHECK、唯一约束、17 条表注释和 188 条字段注释。
  8. WHERE column IS NOT NULL 的部分唯一索引改为普通唯一索引：MySQL 允许多个 NULL。
  9. JSONB GIN 索引 idx_rate_items_dimensions 不自动迁移；MySQL 没有相同的通用 GIN 索引。
     需要按真实查询的 JSON 路径设计生成列/函数索引，不应直接给整个 JSON 列建普通索引。
 10. ON CONFLICT 改为 ON DUPLICATE KEY UPDATE，使用 incoming 行别名。
     MySQL 会匹配任意唯一键，无法完全复制 PostgreSQL 指定冲突目标的行为。
     DO NOTHING 用主键原值赋值实现，不使用可能掩盖数据错误的 INSERT IGNORE。
 11. 使用 utf8mb4_0900_bin，避免默认不区分大小写的排序规则意外合并唯一值。
     具体排序结果仍可能与 PostgreSQL 数据库的原排序规则不同。

验证：
  已在独立本地 MySQL 8.4 容器中首次导入及重复执行两份 SQL。
  验证 17 张表、21 个外键、注释、种子数据、中文 JSON、空数组默认值、自增 ID、
  无效外键和 CHECK 数据的拒绝行为。
  未连接或修改云服务器数据库。

范围：
  原 deploy/postgres/init 下的文件未修改；docker-compose.yml 未修改。
  应用仍依赖 asyncpg / psycopg、PostgreSQL 类型以及 PostgreSQL LangGraph Checkpointer。
  仅导入 SQL 不等于应用已经迁移完成；驱动、连接 URL、ORM 类型、数据库专有查询和
  Checkpointer 存储实现还需要独立适配。
  02 脚本只包含原有 chat_threads 和 parent_chunks，不创建 LangGraph 内部检查点表。
