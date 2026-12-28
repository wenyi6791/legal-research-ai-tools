#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
dsh-claim-defense-matrix v2 — 把 evaluate.mjs 产出的 report.json 导出为论文用 CSV 与 LaTeX 三线表（booktabs）

用法：
    python scripts/export_paper_tables.py --report evaluation/report.json --outdir evaluation/tables

输出（每张表同时生成 .csv 与 .tex）：
    table1_descriptives   数据集规模与双人标注一致性（kappa）
    table2_main_results   主要指标：均值 [95% CI]（聚类 bootstrap）
    table3_positions      八位置抽取：金标准/预测/TP/FP/FN/Precision/Recall/Micro-F1/Macro-F1
    table4_error_analysis 错误分析：虚构抗辩率、遗漏抗辩率、引文命中率、时点违规等
    per_case_metrics      每案指标明细（仅 CSV）
"""
import argparse
import csv
import io
import json
import os

KIND_ZH = {
    "occurAssert": "发生主张", "denyFact": "事实否认", "formation": "形成变动", "remedyClaim": "救济请求",
    "barrierDef": "权利障碍抗辩", "extinctDef": "权利消灭抗辩", "barDef": "权利阻止抗辩", "rebuttal": "再抗辩",
}
KINDS = list(KIND_ZH.keys())

MAIN_METRICS = [
    ("positionMacroF1", "八位置 Macro-F1", "Position macro-F1"),
    ("positionMacroF1Strict", "八位置 Macro-F1（严格）", "Position macro-f1 (strict)"),
    ("microF1", "事实抽取 micro-F1（案均）", "Fact micro-f1 (case avg.)"),
    ("matterExactAccuracy", "争点事项精确一致率", "Matter exact acc."),
    ("priorityAccuracy", "主备位识别准确率", "Priority acc."),
    ("targetClaimAccuracy", "诉请配对准确率", "Claim-link acc."),
    ("courtViewAccuracy", "法院态度四分类准确率", "Court-view acc."),
    ("partialSupportF1", "“部分支持”专项 F1", "Partial-support f1"),
    ("anchorHitRate", "引文页码锚点命中率", "Citation anchor hit rate"),
    ("hallucinatedDefenseRate", "虚构抗辩率（越低越好）", "Hallucinated defense rate (↓)"),
    ("omittedDefenseRate", "遗漏抗辩率（越低越好）", "Omitted defense rate (↓)"),
    ("obligationsF1", "实体义务三元组 F1（案均）", "Obligation triple f1"),
    ("elementCoverage", "要件覆盖率", "Element coverage"),
    ("normF1", "法条引用 F1", "Norm citation f1"),
    ("normTimeAccuracy", "法条时点适用正确率", "Norm time-valid acc."),
    ("adoptionRateAllPred", "抗辩支持率（全部分母，预测）", "Adoption rate (all pred.)"),
    ("adoptionRateRespondedPred", "抗辩支持率（回应分母，预测）", "Adoption rate (responded pred.)"),
    ("adoptionRateAllGold", "抗辩支持率（全部分母，金标准）", "Adoption rate (all gold)"),
    ("adoptionRateRespondedGold", "抗辩支持率（回应分母，金标准）", "Adoption rate (responded gold)"),
]
ERROR_METRICS = [
    ("missingQuoteRate", "缺引文比例（预测事实）", "Missing quote rate"),
    ("hallucinatedDefenseRate", "虚构抗辩率", "Hallucinated defense rate"),
    ("omittedDefenseRate", "遗漏抗辩率", "Omitted defense rate"),
    ("anchorHitRate", "引文页码锚点命中率", "Citation anchor hit rate"),
    ("partialSupportF1", "“部分支持”专项 F1", "Partial-support f1"),
    ("elementCoverage", "要件覆盖率", "Element coverage"),
    ("normTimeAccuracy", "法条时点适用正确率", "Norm time-valid acc."),
]
CASE_COLS = [
    "goldFacts", "predFacts", "matchedFacts", "positionMacroF1", "microPrecision", "microRecall", "microF1",
    "counterpartyAccuracy", "matterExactAccuracy", "priorityAccuracy", "targetClaimAccuracy", "courtViewAccuracy", "partialSupportF1",
    "anchorHitRate", "missingQuoteRate", "hallucinatedDefenseRate", "omittedDefenseRate",
    "obligationsGold", "obligationsPred", "obligationsPrecision", "obligationsRecall", "obligationsF1",
    "elementExpected", "elementCovered", "elementCoverage", "normPrecision", "normRecall", "normF1", "normTimeAccuracy", "normTimeViolations",
    "adoptionRateAllPred", "adoptionRateRespondedPred",
]


def fmt(v, digits=3, pct=False):
    if v is None:
        return "—"
    if isinstance(v, bool):
        return "是" if v else "否"
    if isinstance(v, int):
        return str(v)
    try:
        f = float(v)
    except Exception:
        return str(v)
    if pct:
        return f"{f * 100:.1f}%"
    return f"{f:.{digits}f}"


def tex_escape(s):
    s = str(s)
    for a, b in [("\\", r"\textbackslash{}"), ("&", r"\&"), ("%", r"\%"), ("$", r"\$"), ("#", r"\#"), ("_", r"\_"),
                 ("{", r"\{"), ("}", r"\}"), ("~", r"\textasciitilde{}"), ("^", r"\textasciicircum{}")]:
        s = s.replace(a, b)
    return s


def write_csv(path, header, rows):
    with io.open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        for r in rows:
            w.writerow(r)


def write_tex(path, caption, label, colspec, header, rows, note=None):
    lines = []
    lines.append("% 需要导言区：\\usepackage{booktabs}")
    lines.append("\\begin{table}[htbp]")
    lines.append("  \\centering")
    lines.append("  \\caption{%s}" % tex_escape(caption))
    lines.append("  \\label{%s}" % label)
    lines.append("  \\begin{tabular}{%s}" % colspec)
    lines.append("    \\toprule")
    lines.append("    " + " & ".join(tex_escape(h) for h in header) + r" \\")
    lines.append("    \\midrule")
    for r in rows:
        lines.append("    " + " & ".join(tex_escape(c) for c in r) + r" \\")
    lines.append("    \\bottomrule")
    lines.append("  \\end{tabular}")
    if note:
        lines.append("  \\par\\smallskip{\\footnotesize %s}" % tex_escape(note))
    lines.append("\\end{table}")
    io.open(path, "w", encoding="utf-8").write("\n".join(lines) + "\n")


def main():
    ap = argparse.ArgumentParser(description="导出论文用 CSV / LaTeX 三线表")
    ap.add_argument("--report", default="evaluation/report.json")
    ap.add_argument("--outdir", default="evaluation/tables")
    args = ap.parse_args()
    if not os.path.exists(args.report):
        raise SystemExit("找不到报告文件：%s（先运行 node scripts/evaluate.mjs --out ...）" % args.report)
    report = json.load(io.open(args.report, encoding="utf-8"))
    outdir = args.outdir
    os.makedirs(outdir, exist_ok=True)
    boot = (report.get("bootstrap") or {}).get("metrics") or {}
    macro = report.get("factMacro") or {}
    totals = report.get("totals") or {}

    # ---------- Table 1 数据集与标注一致性 ----------
    rows1 = [
        ["金标准案件数", report.get("caseCount", 0)],
        ["匹配预测案件数", report.get("matchedCaseCount", 0)],
        ["缺预测案件数", len(report.get("missingPred") or [])],
        ["金标准事实条目", totals.get("goldFacts", 0)],
        ["预测事实条目", totals.get("predFacts", 0)],
        ["已配对事实条目", totals.get("matchedFacts", 0)],
        ["金标准义务条目", totals.get("goldObligations", 0)],
        ["预测义务条目", totals.get("predObligations", 0)],
    ]
    kappa = report.get("kappa")
    if kappa:
        rows1.append(["双人标注对齐事实数", kappa.get("alignedFacts", 0)])
        for field, k in (kappa.get("fields") or {}).items():
            rows1.append(["Kappa：%s" % field, "%s（%s，n=%s）" % (fmt(k.get("kappa")), k.get("interpretation", ""), k.get("n"))])
        co = kappa.get("claimsOutcome")
        if co:
            rows1.append(["Kappa：claims.outcome", "%s（%s，n=%s）" % (fmt(co.get("kappa")), co.get("interpretation", ""), co.get("n"))])
    write_csv(os.path.join(outdir, "table1_descriptives.csv"), ["项目", "数值"], rows1)
    write_tex(os.path.join(outdir, "table1_descriptives.tex"), "数据集规模与双人标注一致性", "tab:cdm-desc", "lr",
              ["项目", "数值"], rows1, "注：Kappa 按事实单元对齐后计算；区间判定采用 Landis & Koch 标准。")

    # ---------- Table 2 主要结果 ----------
    rows2 = []
    for key, zh, en in MAIN_METRICS:
        b = boot.get(key)
        if b:
            val = "%s [%s, %s]" % (fmt(b.get("point")), fmt(b.get("lo")), fmt(b.get("hi")))
            n = b.get("n")
        else:
            val = fmt(macro.get(key))
            n = None
        rows2.append([zh, en, fmt(macro.get(key)), val, n if n is not None else "—"])
    write_csv(os.path.join(outdir, "table2_main_results.csv"), ["指标", "Metric", "均值", "均值 [95% CI]", "案件数"], rows2)
    write_tex(os.path.join(outdir, "table2_main_results.tex"), "主要评测结果（案件级宏平均与聚类 bootstrap 95% 置信区间）", "tab:cdm-main", "llcc",
              ["指标", "Metric", "均值", "95% CI"], [[r[0], r[1], r[2], r[3]] for r in rows2],
              "注：置信区间按同一纠纷分组（groupId）聚类自助抽样得到；虚构抗辩率与遗漏抗辩率越低越好。")

    # ---------- Table 3 八位置 ----------
    pk = report.get("perKind") or {}
    rows3 = []
    for k in KINDS:
        d = pk.get(k) or {}
        rows3.append([k, KIND_ZH.get(k, ""), d.get("gold", 0), d.get("pred", 0), d.get("tp", 0), d.get("fp", 0), d.get("fn", 0),
                      fmt(d.get("precision")), fmt(d.get("recall")), fmt(d.get("f1")), fmt(d.get("macroF1"))])
    write_csv(os.path.join(outdir, "table3_positions.csv"),
              ["kind", "位置", "金标准数", "预测数", "TP", "FP", "FN", "Precision", "Recall", "Micro-F1", "Macro-F1"], rows3)
    write_tex(os.path.join(outdir, "table3_positions.tex"), "八位置抽取分项结果", "tab:cdm-pos", "llrrrrrrrr",
              ["位置", "Kind", "金标准", "预测", "TP", "FP", "FN", "P", "R", "Micro-F1", "Macro-F1"],
              [[r[1], r[0], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10]] for r in rows3],
              "注：Precision/Recall/Micro-F1 为跨案池化口径；Macro-F1 为案件级 F1 的算术平均。")

    # ---------- Table 4 错误分析 ----------
    rows4 = []
    for key, zh, en in ERROR_METRICS:
        b = boot.get(key)
        ci = "%s [%s, %s]" % (fmt(b.get("point")), fmt(b.get("lo")), fmt(b.get("hi"))) if b else "—"
        rows4.append([zh, en, fmt(macro.get(key)), ci])
    rows4.append(["法条时点违规条数", "Norm time violations (total)", totals.get("normTimeViolations", 0), "—"])
    rows4.append(["法条时点未判定条数", "Norm time unevaluated (total)", totals.get("normTimeUnevaluated", 0), "—"])
    rows4.append(["预测事实引文受检条数", "Anchors checked (total)", totals.get("anchorChecked", 0), "—"])
    rows4.append(["缺要件检视的案件数", "Cases w/o element review", totals.get("casesMissingReasoning", 0), "—"])
    rows4.append(["缺原文无法检锚点的案件数", "Cases w/o document text", totals.get("casesWithoutDoc", 0), "—"])
    write_csv(os.path.join(outdir, "table4_error_analysis.csv"), ["指标", "Metric", "均值/总数", "均值 [95% CI]"], rows4)
    write_tex(os.path.join(outdir, "table4_error_analysis.tex"), "错误分析与幻觉控制", "tab:cdm-error", "llcc",
              ["指标", "Metric", "均值/总数", "95% CI"], rows4,
              "注：引文锚点命中率要求引文逐字出现在其所标注页码；时点未判定指缺少日期或条文未收录，不计入正确率分母。")

    # ---------- 每案明细 ----------
    per_case = report.get("perCase") or []
    header = ["caseId", "groupId", "title", "matched"] + CASE_COLS
    rows_pc = []
    for pc in per_case:
        m = pc.get("metrics") or {}
        rows_pc.append([pc.get("caseId"), pc.get("groupId"), pc.get("title"), "1" if pc.get("matched") else "0"] + [m.get(c) for c in CASE_COLS])
    write_csv(os.path.join(outdir, "per_case_metrics.csv"), header, rows_pc)

    print("已导出到 %s：" % outdir)
    for f in sorted(os.listdir(outdir)):
        print("  -", f)


if __name__ == "__main__":
    main()
