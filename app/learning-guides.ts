export const learningGuides = [
  { slug: "start-with-python", category: "Programming", title: "Your first week with Python", summary: "A small, practical plan for turning a blank editor into a working program.", minutes: 4, program: "python", icon: "code",
    sections: [
      {title:"Start with one small question",text:"Choose a problem you can explain in one sentence: calculate a total, organise a list, or count words. A narrow problem makes it easier to see whether your code works.",task:"Write down the input, the expected output, and one example."},
      {title:"Make the simplest version work",text:"Begin with variables and a few sample values. Print the result before adding menus, extra options, or a user interface. Change one thing at a time so you can tell what caused a problem.",task:"Build a small calculation and test it with three different inputs."},
      {title:"Look for repetition",text:"When a calculation repeats, try a loop. When a group of statements has a clear job, try a function. Give variables names that describe what they hold.",task:"Move a repeated operation into a function with a clear name."},
      {title:"Explain your work",text:"Keep a short note about what the program does, how to run it, and a limitation you still want to fix. Explaining your decisions is part of learning to program.",task:"Add a short README and describe one improvement you would make next."},
    ] },
  { slug: "data-to-dashboard", category: "Data skills", title: "From a spreadsheet to a useful insight", summary: "Ask a better question, clean your data, and choose a chart that answers it.", minutes: 5, program: "data-analytics", icon: "chart",
    sections: [
      {title:"Choose the question before the chart",text:"A dashboard should help someone understand something specific. Ask which category changed, what is missing, or where a trend differs. Decide which columns you need before collecting more data.",task:"Write one question your dataset can answer."},
      {title:"Check what each row means",text:"Look for duplicated records, missing values, inconsistent dates, and mixed units. Keep an untouched copy of the original data and record the changes you make.",task:"Check duplicates and missing values; document how you handle them."},
      {title:"Match the chart to the comparison",text:"A bar chart can compare categories. A line chart can show change over time. Label units clearly and avoid decorative elements that make the numbers harder to compare.",task:"Create one chart with a clear title, labels, and units."},
      {title:"Write the takeaway and the limitation",text:"Explain the main observation in plain language. Separate what the data shows from what you think might explain it. A useful analysis also says what the available data cannot tell you.",task:"Write a two-sentence insight and one limitation."},
    ] },
  { slug: "present-your-project", category: "Project skills", title: "Present a project with confidence", summary: "Build a clear story around the problem, your decisions, and what you learned.", minutes: 4, program: "projects", icon: "presentation",
    sections: [
      {title:"Lead with the problem",text:"Introduce who the project is for and the problem it addresses. A specific example gives your audience a reason to care before you discuss the tools.",task:"Describe the problem and intended user in two sentences."},
      {title:"Show one complete example",text:"Walk through an input, the important processing steps, and the output. Choose a small example you understand well. Keep a backup screenshot in case the live demonstration fails.",task:"Rehearse a short demonstration from start to finish."},
      {title:"Explain one decision",text:"Talk about a choice you made: a data structure, a visualisation, or an evaluation method. Explain the trade-off rather than just naming the technology.",task:"Prepare an explanation of one technical choice and its trade-off."},
      {title:"Be clear about limitations",text:"Discuss what you tested, what remains incomplete, and a sensible next improvement. If you do not know an answer, say what you would check to find it.",task:"List two limitations and one realistic next step."},
    ] },
];
