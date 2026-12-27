# Data analysis that holds up
> Go from a messy file to a claim you can defend. Pick one public dataset and keep it the whole way.

## Getting it straight #sql
### Questions before queries
- Choose a dataset and write five questions it might answer ~40m !light ^questions
- Profile every column: type, missing values, range, surprises ~50m after:questions ^profile
- Joins: predict the row count before running each one ~60m ^joins
- Rewrite a nested query with common table expressions ~45m after:joins
- Running totals and ranks with window functions ~60m after:joins

## Cleaning #python
### Repeatable steps
- Load the data in pandas and assert what must be true ~50m after:profile ^load [10 minutes to pandas](https://pandas.pydata.org/docs/user_guide/10min.html)
- Handle missing values three ways and compare the results ~60m after:load
- Reshape between wide and long without losing rows ~50m after:load
- Turn the notebook into one script that runs from scratch ~70m !deep after:load

## Reasoning #statistics
### Uncertainty
- Simulate the sampling distribution of a mean ~50m ^sampling
- Build a bootstrap confidence interval by hand ~60m after:sampling ^boot
- Run a permutation test and say what the p-value does not mean ~60m !deep after:boot
### Cause and confusion
- Find a real example of Simpson's paradox and draw it ~50m
- List the confounders behind your strongest correlation ~45m !light
- Fit a linear regression and check the residuals ~75m !deep after:sampling

## Showing it #communication
### Charts and claims
- Draw the same data four ways and keep one ~50m
- Remove everything from a chart that does not earn its place ~35m !light
- Write a one-page finding: claim, evidence, limits ~70m !deep ^finding
- Have someone else reproduce your number ~45m after:finding
