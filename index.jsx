import Layout from "./Layout.jsx";

import DataProcessor from "./DataProcessor";

import JobHistory from "./JobHistory";

import ResultsToSlack from "./ResultsToSlack";

import DataAnalysis from "./DataAnalysis";

import ConfigLibrary from "./ConfigLibrary";

import AnalysisHistory from "./AnalysisHistory";

import Assistant from "./Assistant";

import Settings from "./Settings";

import Dashboard from "./Dashboard";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    DataProcessor: DataProcessor,
    
    JobHistory: JobHistory,
    
    ResultsToSlack: ResultsToSlack,
    
    DataAnalysis: DataAnalysis,
    
    ConfigLibrary: ConfigLibrary,
    
    AnalysisHistory: AnalysisHistory,
    
    Assistant: Assistant,
    
    Settings: Settings,
    
    Dashboard: Dashboard,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<DataProcessor />} />
                
                
                <Route path="/DataProcessor" element={<DataProcessor />} />
                
                <Route path="/JobHistory" element={<JobHistory />} />
                
                <Route path="/ResultsToSlack" element={<ResultsToSlack />} />
                
                <Route path="/DataAnalysis" element={<DataAnalysis />} />
                
                <Route path="/ConfigLibrary" element={<ConfigLibrary />} />
                
                <Route path="/AnalysisHistory" element={<AnalysisHistory />} />
                
                <Route path="/Assistant" element={<Assistant />} />
                
                <Route path="/Settings" element={<Settings />} />
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}