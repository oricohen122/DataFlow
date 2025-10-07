import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function DataPreview({ data }) {
  if (!data || data.length === 0) return null;
  
  // Get all headers from the flattened data of the first post
  const headers = data.length > 0 ? Object.keys(data[0] || {}) : [];

  return (
    <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
            <Eye className="w-4 h-4 text-purple-600" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-slate-900">Annotation Data Preview</CardTitle>
            <p className="text-slate-600 mt-1">A sample of your processed annotation data</p>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="border border-slate-200 rounded-xl overflow-auto max-h-96">
            <Table>
                <TableHeader className="bg-slate-50 sticky top-0">
                    <TableRow>
                        {headers.map(header => (
                            <TableHead key={header} className="text-xs px-2 py-2 whitespace-nowrap">{header.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map((row, index) => (
                        <TableRow key={row.annotation_id || index}>
                            {headers.map(header => (
                                <TableCell key={header} className="text-xs px-2 py-1.5 whitespace-nowrap">
                                    {Array.isArray(row[header]) 
                                        ? row[header].join('; ')
                                        : typeof row[header] === 'boolean' 
                                        ? String(row[header]).toUpperCase()
                                        : row[header] ?? <span className="text-slate-400">N/A</span>
                                    }
                                </TableCell>
                            ))}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
      </CardContent>
    </Card>
  );
}