from flask import Flask, request, jsonify   
import pickle
import numpy as np
from train_model import RandomForestRegressorCustom,DecisionTreeRegressor
import matplotlib.pyplot as plt
import os
import time
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
# Load the trained Random Forest model (custom, saved with pickle)
with open('dependency_health_model.pkl', 'rb') as f:
    model = pickle.load(f)

app = Flask(__name__)
UPLOAD_FOLDER = 'static/plots'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
@app.route('/predict', methods=['POST'])
def predict():
    try:
        # Get JSON data from request
        data = request.get_json()

        # Extract features in correct order as numpy array
        features = np.array([
            data['outdatedPercentage'],
            data['criticalVulnerabilities'],
            data['highVulnerabilities'],
            data['mediumVulnerabilities'],
            data['lowVulnerabilities']
        ]).reshape(1, -1)

          # Predict with your custom Random Forest model
        prediction = model.predict(features)

        # mae = mean_absolute_error(y, predictions)
        # mse = mean_squared_error(y, predictions)
        # r2 = r2_score(y, predictions)

        # print("MAE:", mae)
        # print("MSE:", mse)
        # print("R²:", r2)
        return jsonify({'healthScore': float(prediction[0])})

    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(port=8000)
