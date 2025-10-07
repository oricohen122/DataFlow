export class SimpleDataFlattener {
  constructor(selectedColumns) {
    this.selectedColumns = selectedColumns;
  }

  flattenPost(post, index) {
    const row = {};

    // Extract basic fields from post.data
    row._id = post.data?.id || post.id || `post_${index}`;
    row.client_id = post.data?.client_id || '';
    row.config_id = post.data?.config_id || '';
    
    // Add ALL fields from post.data
    if (post.data) {
      Object.keys(post.data).forEach(key => {
        row[key] = post.data[key];
      });
    }

    // Extract annotation values from first completed annotation
    if (post.annotations && post.annotations.length > 0) {
      const firstAnnotation = post.annotations.find(ann => ann.completed_by && !ann.was_cancelled) || post.annotations[0];

      if (firstAnnotation?.result) {
        firstAnnotation.result.forEach(result => {
          const fieldName = result.from_name || result.to_name;
          if (fieldName) {
            const value = result.value || {};
            
            if (result.type === 'choices') {
              row[fieldName] = Array.isArray(value.choices) ? value.choices.join(', ') : (value.choices || '');
            } else if (result.type === 'textarea') {
              row[fieldName] = Array.isArray(value.text) ? value.text.join(' ') : (value.text || '');
            } else if (result.type === 'rating') {
              row[fieldName] = value.rating || '';
            } else {
              row[fieldName] = JSON.stringify(value);
            }
          }
        });
      }
    }

    // Apply fixed value rules based on selected columns
    if (this.selectedColumns.includes('is_relevant') && !row.is_relevant) {
      row.is_relevant = 'TRUE'; // Fixed value
    }
    
    if (this.selectedColumns.includes('categories') && !row.categories) {
      row.categories = row.config_id; // Categories = config_id
    }
    
    if (this.selectedColumns.includes('dataset') && !row.dataset) {
      row.dataset = 'TRUE'; // Fixed value
    }

    // Filter to ONLY selected columns
    const filteredRow = {};
    this.selectedColumns.forEach(col => {
      filteredRow[col] = row[col] !== undefined ? row[col] : '';
    });

    return filteredRow;
  }

  processData(jsonData) {
    const flattenedData = jsonData.map((post, index) => this.flattenPost(post, index));
    
    return {
      data: flattenedData,
      headers: this.selectedColumns, // Use selected columns in exact order
      totalRecords: flattenedData.length
    };
  }
}