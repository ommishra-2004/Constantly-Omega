import pandas as pd
import json
df = pd.read_csv('questions.csv')
# df.drop([0,3,9],inplace=True)
# df.reset_index(drop=True,inplace=True)

# print(df.columns)
# df.to_csv('questions.csv')

# df2 = pd.read_csv('questions.csv')
print(df['title'])