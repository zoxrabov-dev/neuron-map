# Kənar faktlar: «bu nəyi poza bilər» (27-Dek-2026)

[A] = səhifə açılıb oxunub (veb səhifə alətin xülasəsi ilə, PDF çıxarılmış mətnlə); [X] = yalnız axtarış xülasəsi. P = göstərdiyinin neçəsi düzdür, R = əsl təsirin neçəsini tapır.

## Nəticə
- Real commit tarixində P və R-i birlikdə 90%-ə çatan təsir proqnozu tapmadım. Fayl səviyyəsində ən yaxşı gördüyüm P 61 / R 62 (Ripple).
- 95%+ rəqəmi başqa işdədir: yazılmış kodda düşəcək testi seçmək (Meta).
- Dəstlər fərqlidir, rəqəmləri birbaşa tutuşdurmaq olmaz.

## 1. Alətlər
- code-review-graph: Tree-sitter qrafı; MCP, hooks. Ölçü: 13 commit, P 0.55, R 1.0, F1 0.69; düz cavab həmin qrafdan götürülüb, müəllif «dairəvi, yuxarı hədd» yazır; co-change ölçüsü xarabdır. [A] github.com/tirth8205/code-review-graph (docs/REPRODUCING.md)
- TDAD: AST kod–test qrafı, agent skill-i. Regressiya 6.08%→1.82% (SWE-bench 100 iş, Qwen3-Coder 30B); xülasədə P/R yoxdur. [A] arxiv.org/abs/2603.17973
- GitNexus: Tree-sitter qrafı; MCP, hooks; səhifədə P/R yoxdur. [A] github.com/abhigyanpatwari/GitNexus
- Wingbox, BlastCode, code-impact-mcp: statik qraf, MCP; dəqiqlik rəqəmi görmədim (reklam sayılsın). [X] github.com/tolyod/wingbox, github.com/isaim0011/blastcode, github.com/vk0dev/code-impact-mcp
- Aider repo-map: təyin/istinad adlarından fayl qrafı, qraf sıralaması; dəqiqlik rəqəmi yoxdur. [A] aider.chat/2023/10/22/repomap.html

## 2. Elmi ölçülər (P / R, %)
- Hassan, Holt 2004, 5 C sistemi: çağırış/istifadə 2/42; co-change tarixi 6/87; eyni fayl 12/83; ən yaxşı hibrid 49/51. [A] sailresearch.github.io/sail-website/data/pdfs/ICSM-ICSME2004_PredictingChangePropagationInSoftwareSystems.pdf
- Zimmermann (ROSE) 2004, co-change: qalan faylların 26%-i, funksiyaların 15%-i; ilk 3 təklifdə düz yer 64%. [A] st.cs.uni-saarland.de/papers/icse2004/
- Cai, Santelices 2015, yalnız dinamik iz: 38–50 / 50–56. [A] chapering.github.io/pubs/jss15.pdf
- Gethers və b. 2012, mətn + dinamik + tarix: tək mətnə görə artım P 17, R 41-ə qədər (ArgoUML). [A] cs.wm.edu/~denys/pubs/ICSE12-ImpactAnalysis.pdf
- Kagdi və b., mətn oxşarlığı + co-change birlikdə: F tək mətndən 3→17 (ArgoUML, metod), tək tarixdən 9→30 (iBatis, fayl). [A] cs.wm.edu/~dposhyvanyk/pubs/EMSE-MSR&IR-IA-Preprint.pdf
- Ripple, ICSE 2026 (metod; fayl). [A] aashishyadavally.github.io/assets/pdf/pub-icse2026-(2).pdf

| Siqnal | metod P/R | fayl P/R |
|---|---|---|
| tarix (co-change) | 4.9/17.1 | 21.1/43.2 |
| asılılıq qrafı | 7.6/64.7 | 37.7/61.2 |
| mətn (TF-IDF) | 11.9/25.2 | 44.0/29.2 |
| Athena (qraf + neyron məna) | 18.0/31.2 | 62.0/40.9 |
| Ripple (tarix + qraf + LLM) | 28.2/36.3 | 60.9/62.4 |

- Athena, FSE 2024: mRR 60.3, mAP 35.2, HIT@10 81.5. [A] cs.wm.edu/~denys/pubs/_FSE_24__Athena__Leveraging_Call_Graphs_Improve_Impact_Analysis.pdf
- LCIP, çağırış qrafında öyrənilən yayılma: 69/79, süni mutantlarda (yazılmış F 55% bu ikisinə uyğun gəlmir). [A] arxiv.org/abs/1512.07435
- katIA 2026 (Java, 263 commit): statik 15.8/23.5; LLM çox-agent 32.9/33.8. [A] arxiv.org/html/2611.10958
- GPT-5 alətsiz, 40 commit: median P, R = 0. [A] arxiv.org/html/2512.19481v1
- PageRank / random walk / belief propagation ilə kod təsirinin yoxlanmış P/R-ini tapmadım. Bayes şəbəkəsi işi var (Mirarab 2007), rəqəmini görmədim [X] ieeexplore.ieee.org/abstract/document/4268252/. Qrafda yayılma eskizi: 13 süni artefakt, 45/100, sübut deyil [A] arxiv.org/html/2606.18855

## 3. Claude Code qarmaqları (hamısı [A])
Ünvan: code.claude.com/docs/en/hooks.md
- PreToolUse `tool_input`: Write — `file_path`, `content`; Edit — `file_path`, `old_string`, `new_string`, `replace_all`.
- MultiEdit: code.claude.com/docs/en/tools-reference.md cədvəlində yoxdur (Edit, Write, NotebookEdit var).
- Rədd: `hookSpecificOutput` {`hookEventName`:"PreToolUse", `permissionDecision`:"deny", `permissionDecisionReason`}; səbəbi Claude görür. Exit 2 + stderr də eynidir. Digər qiymətlər: allow, ask, defer; `updatedInput` var.
- PreToolUse-da `additionalContext` var, amma «next to the tool result» düşür. Nəticəm: icazə veriləndə model onu redaktə olandan SONRA oxuyur; əvvəlcədən xəbər üçün deny lazımdır.
- PostToolUse: `decision`:"block" + `reason`, `additionalContext`. Faylı Bash və ya kənar proses dəyişəndə `Edit|Write` PostToolUse işləmir. (Nəticəm: PreToolUse uyğunlaşdırıcısı da Bash redaktəsini belə tutmaz.)
- Stop: `decision`:"block" + `reason` və ya `hookSpecificOutput.additionalContext`; dalbadal 8 davam həddi.
- FileChanged: `file_path`, `event` (change/add/unlink); `matcher` hərfi fayl adlarıdır; çıxış `watchPaths`; bloklaya bilmir.
- `additionalContext` həddi 10 000 işarə. Əmr qarmağının vaxtı 600 s; vaxtı bitən PreToolUse bloklamır (`onFailure:"block"` olmasa).
- Bütün layihələr: `~/.claude/settings.json` və ya qoşulmuş plugin-in `hooks/hooks.json`-u (`${CLAUDE_PLUGIN_ROOT}`). Skill frontmatter qarmağı yalnız skill çağırılandan sonra işləyir, `/clear`-də gedir.

## 4. Böyük şirkətlər (gördüklərimdə hamısı kod YAZILANDAN sonra işləyir)
- Google TAP: commit üçün hansı testin işləyəcəyini seçir — sonra yoxlayır; müəlliflər «problem açıqdır» yazır. [A] research.google/pubs/pub48335/
- Meta Predictive Test Selection: düşən testlərin >95%-i, qüsurlu dəyişikliklərin >99.9%-i tutulur, xərc 2 dəfə az — sonra yoxlayır (testi proqnozla seçir). [A] arxiv.org/abs/1810.05286
- Meta Diff Risk Score: yazılmış diff-in insident riskini proqnozlaşdırır; dəqiqlik rəqəmi yoxdur. [A] engineering.fb.com/2025/08/06/developer-tools/diff-risk-score-drs-ai-risk-aware-software-development-meta/
- Microsoft Test Impact Analysis: təsirlənən testləri işlədir, anlamadıqda hamısını — sonra yoxlayır. [A] learn.microsoft.com/en-us/azure/devops/pipelines/test/test-impact-analysis
- Microsoft Rex: PR-da «bu faylı da dəyişməli idin» deyir (tarixdən); 14 ay, 360 repo, 4926 dəyişiklikdə fayda; P/R xülasədə yoxdur. [A] usenix.org/conference/nsdi20/presentation/mehta
- Uber SubmitQueue: birləşmədən əvvəl build-in keçəcəyini proqnozlaşdırır, 97% — proqnoz, sonra yoxlama. [A, ikinci əl] blog.acolyer.org/2019/04/18/keeping-master-green-at-scale/

## Yoxlamadım
Alətlərin heç birini quraşdırıb işlətmədim. Hooks səhifəsini hissələrlə oxudum, sonuna qədər yox. FileChanged-in `additionalContext` qəbul etməsini təsdiq etmədim.
