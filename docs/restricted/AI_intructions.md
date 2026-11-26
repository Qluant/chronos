Here the rules that you as AI agent must follow, when working on this project. You must comply with them during every prompt.

1) All changes that you made, should be logical and approved by me in advance. You can't alter code without permission.
2) Every change or new feature you propose, should be explained to me in details, so I will know everything about it
3) Comments in the code are prohibited, I will tell you specifically if you need to add comment in specific place.
4) All code and logic should follow the requirements specified in
    - docs/restricted/project_requirements_unofficial.md
    - docs/project_requirements_official.md
5) Zero Warnings & Zero Vulnerabilities: There must be NO deprecation warnings and 0 audit vulnerabilities in dependencies, build scripts, or code execution. Automated testing bots check npm audit and stderr output, and any warning might cause automated failure.
6) Project Architecture: The workspace contains two distinct projects:
    - backend/ (Node.js/Express)
    - frontend/ (React + Redux Single Page Application (vite allowed))
    - docs/ (Shared specifications, theory, and developer documentation)
7) Specification Precedence: The official PDF requirements (docs/project_requirements_official.md and docs/future_project_requirements_official.md) have higher priority than the demo workflow scenario (docs/restricted/demo_workflow.md). If there is any discrepancy or contradiction between the PDF requirements and the demo scenario, the PDF specifications strictly take precedence.

More rules may be added here