
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ArrowUp, ArrowDown, X, RefreshCw, GripVertical } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

export default function ColumnCustomizer({
  title,
  description,
  availableColumns,
  selectedColumns,
  onColumnsChange,
  defaultColumns
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggleColumn = (column) => {
    if (selectedColumns.includes(column)) {
      onColumnsChange(selectedColumns.filter(col => col !== column));
    } else {
      onColumnsChange([...selectedColumns, column]);
    }
  };

  const handleMoveUp = (index) => {
    if (index === 0) return;
    const newColumns = [...selectedColumns];
    [newColumns[index - 1], newColumns[index]] = [newColumns[index], newColumns[index - 1]];
    onColumnsChange(newColumns);
  };

  const handleMoveDown = (index) => {
    if (index === selectedColumns.length - 1) return;
    const newColumns = [...selectedColumns];
    [newColumns[index], newColumns[index + 1]] = [newColumns[index + 1], newColumns[index]];
    onColumnsChange(newColumns);
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(selectedColumns);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    onColumnsChange(items);
  };

  const handleReset = () => {
    onColumnsChange(defaultColumns || []);
  };

  const unselectedColumns = availableColumns.filter(col => !selectedColumns.includes(col));

  return (
    <Card className="border-slate-200">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base font-semibold text-slate-900">{title}</CardTitle>
            <p className="text-xs text-slate-600 mt-1">{description}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {selectedColumns.length} of {availableColumns.length} selected
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs"
            >
              {isExpanded ? 'Collapse' : 'Customize'}
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-4">
          {/* Selected Columns with Drag and Drop */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-semibold text-slate-700">
                Selected Columns Order (Drag to reorder)
              </Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="text-xs gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                Reset to Default
              </Button>
            </div>
            
            <div className="border rounded-lg p-3 bg-slate-50 max-h-64 overflow-y-auto">
              {selectedColumns.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No columns selected</p>
              ) : (
                <DragDropContext onDragEnd={handleDragEnd}>
                  <Droppable droppableId="selected-columns">
                    {(provided, snapshot) => (
                      <div
                        {...provided.droppableProps}
                        ref={provided.innerRef}
                        className={`space-y-2 ${snapshot.isDraggingOver ? 'bg-blue-50 rounded-lg p-2' : ''}`}
                        style={{ position: 'relative' }}
                      >
                        {selectedColumns.map((column, index) => (
                          <Draggable key={column} draggableId={column} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                style={{
                                  ...provided.draggableProps.style,
                                  position: snapshot.isDragging ? 'relative' : 'static'
                                }}
                                className={`flex items-center gap-2 p-2 bg-white border rounded-lg transition-all ${
                                  snapshot.isDragging ? 'shadow-lg ring-2 ring-blue-400 scale-105 z-50' : 'hover:shadow-md'
                                }`}
                              >
                                <div
                                  {...provided.dragHandleProps}
                                  className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 flex-shrink-0"
                                >
                                  <GripVertical className="w-4 h-4" />
                                </div>
                                
                                <Badge variant="outline" className="text-xs font-mono flex-shrink-0">
                                  #{index + 1}
                                </Badge>
                                
                                <span className="text-sm flex-1 font-mono text-slate-700">
                                  {column}
                                </span>

                                <div className="flex items-center gap-1 flex-shrink-0">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleMoveUp(index)}
                                    disabled={index === 0}
                                    className="h-6 w-6 p-0"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleMoveDown(index)}
                                    disabled={index === selectedColumns.length - 1}
                                    className="h-6 w-6 p-0"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleToggleColumn(column)}
                                    className="h-6 w-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </DragDropContext>
              )}
            </div>
          </div>

          {/* Available Columns */}
          {unselectedColumns.length > 0 && (
            <div>
              <Label className="text-sm font-semibold text-slate-700 mb-2 block">
                Available Columns (Click to add)
              </Label>
              <div className="border rounded-lg p-3 bg-white max-h-48 overflow-y-auto">
                <div className="flex flex-wrap gap-2">
                  {unselectedColumns.map(column => (
                    <button
                      key={column}
                      onClick={() => handleToggleColumn(column)}
                      className="px-2 py-1 text-xs font-mono bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-slate-700 rounded border border-slate-300 hover:border-blue-400 transition-colors"
                    >
                      + {column}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
