#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
清理题目题干中泄露的答案
专门清理单独出现的大写字母 A B C D E
"""

import json
import re

# 读取原始数据
with open('questions_data.json', 'r', encoding='utf-8') as f:
    questions = json.load(f)

cleaned_count = 0
print("开始清理题干中的答案...")

for question in questions:
    original = question['question']
    
    # 清理策略：
    # 1. 清理单独的大写字母（前后有空格、标点或开头结尾）
    # 例如：" A "、"  B  "、" ABCD "等
    # 但保留单词中的字母，如 "ABC公司"、"DNA"等不会被清理
    
    cleaned = original
    
    # 清理模式1: 空格+单个或多个大写字母A-E+空格
    # 例如: "答案是  B  " -> "答案是     "
    cleaned = re.sub(r'\s+[A-E]\s+', '   ', cleaned)
    
    # 清理模式2: 空格+多个大写字母组合+空格
    # 例如: "答案是  ABCD  " -> "答案是     "
    cleaned = re.sub(r'\s+[A-E]{2,}\s+', '   ', cleaned)
    
    # 清理模式3: 句末的大写字母（字母后跟标点符号）
    # 例如: "答案是 A。" -> "答案是  。"
    cleaned = re.sub(r'\s+[A-E]\s*[。，、.;；,]', '   。', cleaned)
    
    # 清理模式4: 多个字母+标点
    cleaned = re.sub(r'\s+[A-E]{2,}\s*[。，、.;；,]', '   。', cleaned)
    
    # 清理多余的空格（把多个空格变成单个空格）
    cleaned = re.sub(r'\s{2,}', ' ', cleaned)
    
    # 去除首尾空格
    cleaned = cleaned.strip()
    
    if cleaned != original:
        question['question'] = cleaned
        cleaned_count += 1
        print(f"题目 {question['id']}: ")
        print(f"  原文: {original}")
        print(f"  清理后: {cleaned}")
        print()

print(f"\n总计清理了 {cleaned_count} 道题目的答案泄露")

# 保存清理后的数据
with open('questions_data.json', 'w', encoding='utf-8') as f:
    json.dump(questions, f, ensure_ascii=False, indent=2)

print("数据已保存到 questions_data.json")
