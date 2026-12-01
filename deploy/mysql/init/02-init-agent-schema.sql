-- MySQL 8.4+ initialization; source: postgres/init/02-init-agent-schema.sql
-- Final schema consolidated from PostgreSQL migrations. Not an upgrade script.
-- UUID -> CHAR(36); arrays -> JSON; JSONB -> JSON.
-- DATETIME(6) stores UTC by convention; it does not retain timezone information.
-- Binary collation preserves case-sensitive identifiers and unique values.
-- Duplicate-key upserts match ANY unique key, unlike PostgreSQL conflict targets.
-- GIN dimensions index omitted: choose MySQL indexes for actual JSON paths.
SET NAMES utf8mb4 COLLATE utf8mb4_0900_bin;
SET time_zone = '+00:00';
CREATE DATABASE IF NOT EXISTS `insurance_agent` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
USE `insurance_agent`;


CREATE TABLE IF NOT EXISTS `chat_threads` (
    id CHAR(36) PRIMARY KEY COMMENT '会话主键，同时作为 LangGraph thread_id',
    user_id BIGINT NOT NULL COMMENT 'JWT 中解析出的业务用户主键',
    title VARCHAR(200) NOT NULL DEFAULT '新会话' COMMENT '会话列表展示标题',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) COMMENT '会话创建时间',
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) COMMENT '最后一次对话或修改标题的时间',
    KEY `idx_chat_threads_user_updated` (user_id, updated_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin COMMENT='用户与智能客服的会话元数据，消息正文由 LangGraph Checkpointer 保存';

CREATE TABLE IF NOT EXISTS `parent_chunks` (
    id CHAR(36) PRIMARY KEY COMMENT '父块主键',
    product_id BIGINT NOT NULL COMMENT '关联的保险产品主键',
    clause_name VARCHAR(300) NOT NULL,
    section_path JSON NOT NULL DEFAULT (JSON_ARRAY()) COMMENT 'Markdown 标题层级路径',
    content TEXT NOT NULL COMMENT '父块完整正文',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) COMMENT '创建时间',
    KEY `idx_parent_chunks_product` (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin COMMENT='用于完整上下文和引用展示的父知识块';

-- Demo seed data; explicit numeric IDs advance AUTO_INCREMENT automatically.
