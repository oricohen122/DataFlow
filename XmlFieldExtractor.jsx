import React from "react";

// Utility function to parse XML and extract field names
export const extractFieldsFromXml = (xmlContent) => {
  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromXML || parser.parseFromString(xmlContent, 'text/xml');
    
    // Check for parsing errors
    const parserError = xmlDoc.getElementsByTagName('parsererror');
    if (parserError.length > 0) {
      throw new Error('Invalid XML format');
    }

    const fields = new Set();
    
    // Extract from_name and name attributes from various input elements
    const inputElements = [
      ...xmlDoc.getElementsByTagName('Choices'),
      ...xmlDoc.getElementsByTagName('TextArea'),
      ...xmlDoc.getElementsByTagName('Rating'),
      ...xmlDoc.getElementsByTagName('Number'),
      ...xmlDoc.getElementsByTagName('DateTime'),
      ...xmlDoc.getElementsByTagName('Radio'),
      ...xmlDoc.getElementsByTagName('Checkbox'),
      ...xmlDoc.getElementsByTagName('Slider'),
      ...xmlDoc.getElementsByTagName('Header') // Add Header elements for fields like config_id
    ];

    inputElements.forEach(element => {
      const fromName = element.getAttribute('name') || element.getAttribute('from_name');
      if (fromName) {
        fields.add(fromName);
      }
    });

    // Also extract variable references from text content (like $config_id)
    const textContent = xmlDoc.documentElement?.textContent || '';
    const variableMatches = textContent.match(/\$(\w+)/g);
    if (variableMatches) {
      variableMatches.forEach(match => {
        const fieldName = match.substring(1); // Remove the $ prefix
        fields.add(fieldName);
      });
    }

    // Add common static fields that are always available
    const staticFields = [
      '_id', 'annotator', 'lead_time', 'reviewer', 
      'review_decision', 'comments', 'client_id', 'config_id', 'dataset', 
      'created_at', 'updated_at'
    ];
    
    staticFields.forEach(field => fields.add(field));

    return Array.from(fields).sort();
  } catch (error) {
    console.error('Error parsing XML:', error);
    return ['_id', 'is_relevant', 'dataset', 'config_id']; // fallback defaults including config_id
  }
};

export default function XmlFieldExtractor() {
  return null; // This is just a utility component
}