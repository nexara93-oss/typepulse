import os, re, json, sys

class Agent:
    def __init__(self, name, role, description):
        self.name = name
        self.role = role
        self.description = description
        self.issues = []
        self.fixes = []
        self.warnings = []
    
    def report(self):
        return {
            'agent': self.name,
            'role': self.role,
            'description': self.description,
            'issues': self.issues,
            'fixes': self.fixes,
            'warnings': self.warnings,
            'status': 'OK' if not self.issues else 'ISSUES FOUND'
        }
    
    def log(self, msg, level='INFO'):
        colors = {'INFO': '\033[94m', 'WARN': '\033[93m', 'ERROR': '\033[91m', 'OK': '\033[92m'}
        reset = '\033[0m'
        print(f"  {colors.get(level, '')}{level}{reset} [{self.name}] {msg}")

def get_project_path():
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def read_file(path):
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return f.read()
    except:
        return None
