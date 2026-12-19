# Future Improvements

1. Implement better approach for calculating a numerical health score and predicting health condition (eg: healthy, warning, critical)
    - Use machine learning models to predict health condition
2. Implement a queue system for processing repository scans
    - Use Redis to implement a queue system for processing repository scans
    - Use multiple workers to process repository scans in parallel
    - Implement rate limiting to prevent abuse

# Choose a Machine Learning Model

## Classification Models (for predicting repository health categories such as Healthy, Moderate, Critical)

        Logistic Regression: Simple and interpretable, works well for binary/multi-class classification.

        Random Forest Classifier: Great for handling complex relationships and non-linear data.

        Support Vector Machine (SVM): Effective for high-dimensional data (like repository metadata).

## Regression Models (for predicting a health score on a continuous scale)

        Linear Regression: Basic regression technique for predicting numerical values.

        Random Forest Regressor: More flexible, handles non-linear relationships well.

        Gradient Boosting: High-performing regression technique, especially for large datasets.

## Regression vs Classification
Regression is basically used for predicting continuous values (eg: health score)
Classification is basically used for predicting discrete values (eg: healthy, warning, critical)

## Continous Data vs Discrete Data
Continous Data: Data that can take any value within a range, it is measured
Discrete Data: Data that can only take specific values, it is counted











<!-- const healthScore = 100 
    - (outdatedPercentage * 0.3)      // Deduct points based on outdated dependencies
    - (criticalVulns * 10)            // Deduct points for critical vulnerabilities
    - (highVulns * 5)                 // Deduct points for high vulnerabilities
    - (mediumVulns * 2)               // Deduct points for medium vulnerabilities
    - (lowVulns * 1);                 // Deduct points for low vulnerabilities -->



why use PAT - classic token in for fetching github apis through octokit
Why Choose Fine-Grained PATs?
Granular Permissions: You can specify exactly which repositories and permissions the token has, minimizing risk if the token is compromised.

Repository-Specific Access: Fine-grained tokens can be limited to specific repositories instead of granting access to all repositories you have access to.

Expiration: They require an expiration date, improving security by limiting token lifetime.

Better Control: Organization owners can enforce policies and require approval for fine-grained tokens accessing org resources.

When to Use Classic PATs?
Some GitHub API endpoints and features still require classic PATs, such as:

Write access to public repositories you don’t own or belong to an organization you’re not a member of.

Access by outside collaborators to organization repositories.

Certain REST API endpoints not yet supported by fine-grained tokens.

Classic PATs have broad access to all repositories you can access and do not require expiration, which poses higher security risks.