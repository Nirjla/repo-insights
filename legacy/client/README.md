How security status is calculated?
I have used gradual scaling instead of just linear scaling
Example , imagine your software project as a castle, external dependencies are like windows and doors, or other external stuffs
so if one of your external dependencies is week , do you determine your castle to 99% secure?
the answer is no right?, so i have used gradual scaling for calculating, security status of the project, core formula is
Security Status=100×(1−sqrt(vulnerabilitiesCount​/dependenciesCount))
Security Status=100×(1−sqrt(Vulnerability Density))
​****