# import pandas as pd
# import numpy as np
# import matplotlib.pyplot as plt
# import pickle
# from train_model import RandomForestRegressorRandom Forest Regressor,DecisionTreeRegressor

# # Load the dataset
# # data = pd.read_csv("repository_health_data.csv")
# data = pd.read_csv("dependency_health_data.csv")
# data = data.head(30)
# # Separate the features (X) and target variable (y)
# X = data.drop('HealthScore', axis=1).values
# y = data['HealthScore'].values

# # Load the trained model (assuming it's saved as 'dependency_health_model.pkl')
# with open('dependency_health_model.pkl', 'rb') as f:
#     model = pickle.load(f)
# # Use the model to predict health scores
# predictions = model.predict(X)

# # Print out some sample predictions
# print("Predictions:", predictions)
# # Plot the predicted health scores
# # plt.figure(figsize=(10, 6))
# # plt.bar(range(len(predictions)), predictions, color='skyblue')
# # plt.xlabel('Sample Index')
# # plt.ylabel('Predicted Health Score')
# # plt.title('Predicted Health Scores for Each Sample')
# # plt.show()

# # Plot true vs predicted health scores
# plt.figure(figsize=(10, 6))
# plt.plot(range(len(y)), y, label='True Health Score', color='blue', marker='o')
# plt.plot(range(len(predictions)), predictions, label='Predicted Health Score', color='red', linestyle='dashed', marker='x')
# plt.xlabel('Sample Index')
# plt.ylabel('Health Score')
# plt.title('True vs Predicted Health Scores')
# plt.legend()
# plt.show()


# # Save the plot as an image file
# plt.figure(figsize=(10, 6))
# plt.bar(range(len(predictions)), predictions, color='skyblue')
# plt.xlabel('Sample Index')
# plt.ylabel('Predicted Health Score')
# plt.title('Predicted Health Scores for Each Sample')

# # Save the plot to a file
# plt.savefig('predicted_health_scores.png')

import matplotlib.pyplot as plt
import numpy as np
import pickle
from train_model import RandomForestRegressorCustom,DecisionTreeRegressor
from sklearn.model_selection import train_test_split
import pandas as pd
# Load the dataset
# data = pd.read_csv("repository_health_data.csv")
data = pd.read_csv("repository_health_data_two.csv")
data = data.head(100)
# Separate the features (X) and target variable (y)
X = data.drop('HealthScore', axis=1).values
y = data['HealthScore'].values

# Load the trained model (assuming it's saved as 'dependency_health_model.pkl')
with open('improved_dependency_health_model.pkl', 'rb') as f:
    model = pickle.load(f)

# Split data for evaluation
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
# Make predictions using the trained model
predicted_health_scores = model.predict(X_test)
test_score = model.score(X_test, y_test)
# Plot the true vs predicted health scores
plt.figure(figsize=(15, 10))

# Plot 1: Test predictions comparison
plt.subplot(2, 3, 2)
test_range = range(len(y_test))  # Use the actual length of test set instead of hardcoded number
plt.plot(test_range, y_test, 'bo-', label='True Health Score', alpha=0.7)
plt.plot(test_range, predicted_health_scores, 'rx--', label='Predicted Health Score', alpha=0.7)
plt.title('Testing: Random Forest Regressor Model')
plt.xlabel('Sample Index')
plt.ylabel('Health Score')
plt.legend()
plt.grid(True, alpha=0.3)

# Plot 2: Scatter plot - Random Forest Regressor
plt.subplot(2, 3, 4)
plt.scatter(y_test, predicted_health_scores, alpha=0.6)
plt.plot([y_test.min(), y_test.max()], [y_test.min(), y_test.max()], 'r--', lw=2)
plt.xlabel('True Health Score')
plt.ylabel('Predicted Health Score')
plt.title(f'Random Forest Regressor Model (R² = {test_score:.3f})')
plt.grid(True, alpha=0.3)

plt.tight_layout()
plt.show()
