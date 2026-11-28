# -*- coding: utf-8 -*-
"""校验工作台导出的 Office 文件（需要 openpyxl / python-docx）
用法：
  python check_office.py xlsx <文件.xlsx>
  python check_office.py docx <文件.docx>
"""
import sys, os

kind, p = sys.argv[1], sys.argv[2]
print("文件:", p, os.path.getsize(p), "bytes")
if kind == "xlsx":
    from openpyxl import load_workbook
    wb = load_workbook(p)
    print("工作表(%d): %s" % (len(wb.sheetnames), " | ".join(wb.sheetnames)))
    for name in wb.sheetnames:
        ws = wb[name]
        print("  %-14s row=%d col=%d  A1=%r" % (name, ws.max_row, ws.max_column, ws.cell(row=1, column=1).value))
else:
    from docx import Document
    d = Document(p)
    print("段落:", len(d.paragraphs), " 表格:", len(d.tables))
    styles = {}
    for para in d.paragraphs:
        key = para.style.name if para.style is not None else None
        styles[key] = styles.get(key, 0) + 1
    print("段落样式:", styles)
    heads = [para.text for para in d.paragraphs if para.text.startswith(("一、", "二、", "三、", "四、", "五、", "六、", "七、", "八、", "九、", "十、"))]
    print("章节:", heads)
    for i, t in enumerate(d.tables[:3]):
        print("表%d:" % i, [[c.text for c in r.cells] for r in t.rows][:2])
