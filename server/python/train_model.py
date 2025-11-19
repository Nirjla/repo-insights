# import numpy as np
# import pandas as pd
# import joblib

# class DecisionTreeRegressor:
#     def __init__(self, max_depth=None, min_samples_split=2):
#         self.max_depth = max_depth
#         self.min_samples_split = min_samples_split
#         self.tree = None

#     def _mse(self, y):
#         return np.mean((y - np.mean(y)) ** 2)

#     def _best_split(self, X, y):
#         m, n_features = X.shape
#         if m <= 1:
#             return None, None
        
#         best_mse = float('inf')
#         best_feature, best_threshold = None, None
        
#         for feature in range(n_features):
#             thresholds = np.unique(X[:, feature])
#             for t in thresholds:
#                 left_mask = X[:, feature] <= t
#                 right_mask = ~left_mask
                
#                 if sum(left_mask) < self.min_samples_split or sum(right_mask) < self.min_samples_split:
#                     continue
                
#                 y_left, y_right = y[left_mask], y[right_mask]
#                 mse_left = self._mse(y_left)
#                 mse_right = self._mse(y_right)
                
#                 weighted_mse = (len(y_left) * mse_left + len(y_right) * mse_right) / m
                
#                 if weighted_mse < best_mse:
#                     best_mse = weighted_mse
#                     best_feature = feature
#                     best_threshold = t
        
#         return best_feature, best_threshold

#     def _build_tree(self, X, y, depth=0):
#         num_samples, num_features = X.shape
        
#         if (self.max_depth is not None and depth >= self.max_depth) or num_samples < self.min_samples_split:
#             return np.mean(y)  # leaf node predicts mean of target
        
#         feature, threshold = self._best_split(X, y)
        
#         if feature is None:
#             return np.mean(y)  # leaf node
        
#         left_mask = X[:, feature] <= threshold
#         right_mask = ~left_mask
        
#         left_tree = self._build_tree(X[left_mask], y[left_mask], depth + 1)
#         right_tree = self._build_tree(X[right_mask], y[right_mask], depth + 1)
        
#         return (feature, threshold, left_tree, right_tree)

#     def fit(self, X, y):
#         self.tree = self._build_tree(X, y)

#     def _predict_one(self, x, node):
#         if not isinstance(node, tuple):
#             return node  # leaf node value
        
#         feature, threshold, left_tree, right_tree = node
        
#         if x[feature] <= threshold:
#             return self._predict_one(x, left_tree)
#         else:
#             return self._predict_one(x, right_tree)

#     def predict(self, X):
#         return np.array([self._predict_one(x, self.tree) for x in X])

# class RandomForestRegressorCustom:
#     def __init__(self, n_estimators=100, max_depth=20, min_samples_split=5, max_features='sqrt'):
#         self.n_estimators = n_estimators
#         self.max_depth = max_depth
#         self.min_samples_split = min_samples_split
#         self.max_features = max_features  # Number of features to consider at each split
#         self.trees = []

#     def _bootstrap_sample(self, X, y):
#         n_samples = X.shape[0]
#         indices = np.random.choice(n_samples, n_samples, replace=True)
#         return X[indices], y[indices]

#     def fit(self, X, y):
#         self.trees = []
#         n_features = X.shape[1]

#         # Interpret max_features parameter
#         if isinstance(self.max_features, str):
#             if self.max_features == 'sqrt':
#                 self.max_features_ = int(np.sqrt(n_features))
#             else:
#                 raise ValueError(f"max_features string option '{self.max_features}' not recognized")
#         elif self.max_features is None:
#             self.max_features_ = n_features
#         else:
#             self.max_features_ = self.max_features

#         for _ in range(self.n_estimators):
#             tree = DecisionTreeRegressor(max_depth=self.max_depth, min_samples_split=self.min_samples_split)
            
#             # Bootstrap sampling
#             X_sample, y_sample = self._bootstrap_sample(X, y)

#             # Select random subset of features for this tree
#             features_idx = np.random.choice(n_features, self.max_features_, replace=False)
            
#             # Store selected features to use during prediction
#             tree.features_idx = features_idx

#             # Train tree on subset of features
#             tree.fit(X_sample[:, features_idx], y_sample)
#             self.trees.append(tree)

#     def predict(self, X):
#         # Collect predictions from each tree using the features each tree was trained on
#         tree_preds = np.array([tree.predict(X[:, tree.features_idx]) for tree in self.trees])
#         return np.mean(tree_preds, axis=0)


# if __name__ == '__main__':
#     # Load your dataset
#     data = pd.read_csv('dependency_health_data.csv')
#     # data = pd.read_csv('repository_health_data.csv')

#     # Convert to numpy arrays for consistent slicing/indexing
#     X = data.drop('HealthScore', axis=1).values
#     y = data['HealthScore'].values

#     # Initialize and train your custom Random Forest
#     model = RandomForestRegressorCustom(
#         n_estimators=10,
#         max_depth=10,
#         min_samples_split=2,
#         max_features='sqrt'  # supports 'sqrt', or None, or integer
#     )
#     model.fit(X, y)

#     # Save the trained model with pickle (since joblib is sklearn-specific)
#     import pickle
#     with open('dependency_health_model.pkl', 'wb') as f:
#         pickle.dump(model, f)

#     print("Model has been trained and saved successfully.")

#     # Optional: Test prediction on training data
#     preds = model.predict(X)
#     print("Sample predictions:", preds[:10])



import numpy as np
import pandas as pd
import pickle
from sklearn.model_selection import train_test_split
import time

class DecisionTreeRegressor:
    def __init__(self, max_depth=None, min_samples_split=2, min_samples_leaf=1, max_features=None):
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.min_samples_leaf = min_samples_leaf
        self.max_features = max_features
        self.tree = None
        self.feature_indices = None

    def _mse(self, y):
        """Calculate Mean Squared Error"""
        if len(y) == 0:
            return 0
        mean_y = np.mean(y)
        return np.mean((y - mean_y) ** 2)

    def _best_split(self, X, y):
        """Find the best split for the given data"""
        m, n_features = X.shape
        if m <= 1:
            return None, None
        
        # Randomly select features to consider (important for Random Forest)
        if self.max_features is not None and self.max_features < n_features:
            feature_indices = np.random.choice(n_features, self.max_features, replace=False)
        else:
            feature_indices = np.arange(n_features)
        
        best_mse_reduction = 0
        best_feature, best_threshold = None, None
        current_mse = self._mse(y)
        
        for feature in feature_indices:
            # Get unique values and sort them
            feature_values = np.unique(X[:, feature])
            
            # Skip if only one unique value
            if len(feature_values) <= 1:
                continue
            
            # Try multiple thresholds between min and max
            min_val, max_val = feature_values[0], feature_values[-1]
            
            # Try percentile-based thresholds for better splits
            thresholds = []
            for pct in [10, 25, 50, 75, 90]:
                threshold = np.percentile(X[:, feature], pct)
                if min_val < threshold < max_val:
                    thresholds.append(threshold)
            
            # Also try midpoints between consecutive unique values
            for i in range(len(feature_values) - 1):
                threshold = (feature_values[i] + feature_values[i + 1]) / 2
                thresholds.append(threshold)
            
            # Remove duplicates and sort
            thresholds = sorted(list(set(thresholds)))
            
            for threshold in thresholds:
                left_mask = X[:, feature] <= threshold
                right_mask = ~left_mask
                
                # Check minimum samples constraints
                n_left, n_right = np.sum(left_mask), np.sum(right_mask)
                if (n_left < self.min_samples_leaf or 
                    n_right < self.min_samples_leaf or
                    n_left < self.min_samples_split or 
                    n_right < self.min_samples_split):
                    continue
                
                y_left, y_right = y[left_mask], y[right_mask]
                
                # Calculate weighted MSE after split
                mse_left = self._mse(y_left)
                mse_right = self._mse(y_right)
                weighted_mse = (n_left * mse_left + n_right * mse_right) / m
                
                # Calculate MSE reduction
                mse_reduction = current_mse - weighted_mse
                
                if mse_reduction > best_mse_reduction:
                    best_mse_reduction = mse_reduction
                    best_feature = feature
                    best_threshold = threshold
        
        return best_feature, best_threshold

    def _build_tree(self, X, y, depth=0):
        """Recursively build the decision tree"""
        num_samples = X.shape[0]
        
        # Stopping criteria
        if (self.max_depth is not None and depth >= self.max_depth or 
            num_samples < self.min_samples_split or
            num_samples < 2 * self.min_samples_leaf or
            self._mse(y) < 1e-7):  # Very small variance
            return np.mean(y)  # Return leaf value
        
        feature, threshold = self._best_split(X, y)
        
        if feature is None:  # No valid split found
            return np.mean(y)
        
        left_mask = X[:, feature] <= threshold
        right_mask = ~left_mask
        
        # Recursively build left and right subtrees
        left_tree = self._build_tree(X[left_mask], y[left_mask], depth + 1)
        right_tree = self._build_tree(X[right_mask], y[right_mask], depth + 1)
        
        return {
            'feature': feature,
            'threshold': threshold,
            'left': left_tree,
            'right': right_tree
        }

    def fit(self, X, y):
        """Train the decision tree"""
        # Convert to numpy arrays if needed
        if hasattr(X, 'values'):
            X = X.values
        if hasattr(y, 'values'):
            y = y.values
            
        self.tree = self._build_tree(X, y)

    def _predict_one(self, x, node):
        """Predict a single sample"""
        if not isinstance(node, dict):
            return node  # Leaf node value
        
        if x[node['feature']] <= node['threshold']:
            return self._predict_one(x, node['left'])
        else:
            return self._predict_one(x, node['right'])

    def predict(self, X):
        """Predict multiple samples"""
        # Convert to numpy array if needed
        if hasattr(X, 'values'):
            X = X.values
            
        if self.tree is None:
            raise ValueError("Tree has not been fitted yet. Call fit() first.")
            
        return np.array([self._predict_one(x, self.tree) for x in X])


class RandomForestRegressorCustom:
    def __init__(self, n_estimators=100, max_depth=None, min_samples_split=2, 
                 min_samples_leaf=1, max_features='sqrt', bootstrap=True, 
                 random_state=None, n_jobs=1):
        self.n_estimators = n_estimators
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.min_samples_leaf = min_samples_leaf
        self.max_features = max_features
        self.bootstrap = bootstrap
        self.random_state = random_state
        self.n_jobs = n_jobs
        self.trees = []
        self.feature_importances_ = None

    def _bootstrap_sample(self, X, y):
        """Create bootstrap sample"""
        n_samples = X.shape[0]
        if self.bootstrap:
            indices = np.random.choice(n_samples, n_samples, replace=True)
            return X[indices], y[indices]
        else:
            return X, y

    def _get_max_features(self, n_features):
        """Determine number of features to use"""
        if isinstance(self.max_features, str):
            if self.max_features == 'sqrt':
                return max(1, int(np.sqrt(n_features)))
            elif self.max_features == 'log2':
                return max(1, int(np.log2(n_features)))
            elif self.max_features == 'auto':
                return max(1, int(np.sqrt(n_features)))
            else:
                raise ValueError(f"max_features string option '{self.max_features}' not recognized")
        elif self.max_features is None:
            return n_features
        elif isinstance(self.max_features, float):
            return max(1, int(self.max_features * n_features))
        else:
            return min(self.max_features, n_features)

    def fit(self, X, y):
        """Train the random forest"""
        # Set random seed for reproducibility
        if self.random_state is not None:
            np.random.seed(self.random_state)
        
        # Convert to numpy arrays if needed
        if hasattr(X, 'values'):
            X = X.values
        if hasattr(y, 'values'):
            y = y.values
            
        self.trees = []
        n_samples, n_features = X.shape
        self.max_features_ = self._get_max_features(n_features)
        
        print(f"Training {self.n_estimators} trees with max {self.max_features_} features each...")
        
        for i in range(self.n_estimators):
            if (i + 1) % 20 == 0:
                print(f"Training tree {i + 1}/{self.n_estimators}")
                
            # Create tree with feature subsampling
            tree = DecisionTreeRegressor(
                max_depth=self.max_depth, 
                min_samples_split=self.min_samples_split,
                min_samples_leaf=self.min_samples_leaf,
                max_features=self.max_features_  # Pass max_features to tree
            )
            
            # Bootstrap sampling
            X_sample, y_sample = self._bootstrap_sample(X, y)
            
            # Random feature selection is now handled inside the tree
            tree.fit(X_sample, y_sample)
            self.trees.append(tree)
        
        print("Training completed!")

    def predict(self, X):
        """Make predictions"""
        if not self.trees:
            raise ValueError("Forest has not been fitted yet. Call fit() first.")
            
        # Convert to numpy array if needed
        if hasattr(X, 'values'):
            X = X.values
            
        # Collect predictions from each tree
        predictions = np.array([tree.predict(X) for tree in self.trees])
        
        # Average predictions from all trees
        return np.mean(predictions, axis=0)

    def score(self, X, y):
        """Calculate R² score"""
        y_pred = self.predict(X)
        ss_res = np.sum((y - y_pred) ** 2)
        ss_tot = np.sum((y - np.mean(y)) ** 2)
        return 1 - (ss_res / ss_tot)


def train_model():
    """Train custom model"""
    print("Loading data...")
    # data = pd.read_csv('dependency_health_data.csv')
    # data = pd.read_csv('repository_health_data.csv')
    data = pd.read_csv('repository_health_data_two.csv')
    print("Using dependency health data")
    # Prepare data
    X = data.drop('HealthScore', axis=1).values
    y = data['HealthScore'].values
    print(f"Data shape: {X.shape}")
    print(f"Target range: {y.min():.2f} - {y.max():.2f}")
    # Split data for evaluation
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    # Initialize and train model
    model = RandomForestRegressorCustom(
        n_estimators=100,
        max_depth=10,  
        min_samples_split=5,
        min_samples_leaf=2,
        max_features='sqrt',
        bootstrap=True,
        random_state=42
    )
    print("\nTraining model...")
    start_time = time.time()
    model.fit(X_train, y_train)
    training_time = time.time() - start_time  
    # Evaluate model
    train_score = model.score(X_train, y_train)
    test_score = model.score(X_test, y_test)
    print(f"\nModel Performance:")
    print(f"Training time: {training_time:.2f} seconds")
    print(f"Training R²: {train_score:.4f}")
    print(f"Testing R²: {test_score:.4f}")
    # Save the model
    with open('improved_dependency_health_model.pkl', 'wb') as f:
        pickle.dump(model, f)
    print("\nModel saved successfully!")
    return model, X_test, y_test

if __name__ == '__main__':
    model, X_test, y_test = train_model()