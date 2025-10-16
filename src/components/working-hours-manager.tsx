
"use client";

import { useState, useEffect } from "react";
import type { Seller, DayOfWeek, TimeShift, UserProfile } from "@/types";
import { Button } from "./ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./ui/card";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";
import { Clock, Plus, PlusCircle, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Timestamp } from "firebase/firestore";

interface WorkingHoursManagerProps {
  seller: NonNullable<UserProfile['sellerProfile']>;
  onSave: (data: Partial<Pick<UserProfile, 'sellerProfile'>>) => void;
}

const dayTranslations: Record<DayOfWeek, string> = {
  monday: "Lunes",
  tuesday: "Martes",
  wednesday: "Miércoles",
  thursday: "Jueves",
  friday: "Viernes",
  saturday: "Sábado",
  sunday: "Domingo",
};

const dayOrder: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const timeOptions = Array.from({ length: 48 }, (_, i) => {
    const hours = Math.floor(i / 2);
    const minutes = i % 2 === 0 ? '00' : '30';
    return `${String(hours).padStart(2, '0')}:${minutes}`;
});


export function WorkingHoursManager({ seller, onSave }: WorkingHoursManagerProps) {
  const [manualStatus, setManualStatus] = useState(seller.manualStatus || 'closed');
  const [temporaryCloseUntil, setTemporaryCloseUntil] = useState<Timestamp | null>(seller.temporaryCloseUntil || null);
  const [workingDays, setWorkingDays] = useState<DayOfWeek[]>(seller.workingDays || []);
  const [shifts, setShifts] = useState<TimeShift[]>(seller.shifts || []);

  useEffect(() => {
    if (temporaryCloseUntil && temporaryCloseUntil.toMillis() < Date.now()) {
      setTemporaryCloseUntil(null);
    }
  }, [temporaryCloseUntil]);

  const handleDayToggle = (day: DayOfWeek) => {
    setWorkingDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleAddShift = (day: DayOfWeek) => {
    setShifts(prev => [...prev, { day, opening: "09:00", closing: "17:00" }]);
  };

  const handleRemoveShift = (index: number) => {
    setShifts(prev => prev.filter((_, i) => i !== index));
  };
  
  const handleShiftChange = (index: number, type: 'opening' | 'closing', value: string) => {
    setShifts(prev => {
        const newShifts = [...prev];
        newShifts[index][type] = value;
        return newShifts;
    });
  }

  const handleTemporaryClose = (hours: number) => {
    const newCloseUntil = Timestamp.fromMillis(Date.now() + hours * 60 * 60 * 1000);
    setTemporaryCloseUntil(newCloseUntil);
  };
  
  const handleCustomTemporaryClose = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const now = new Date();
    const closeDate = new Date(now);
    closeDate.setHours(hours, minutes, 0, 0);
    if(closeDate < now) { 
      closeDate.setDate(closeDate.getDate() + 1);
    }
    const newTimestamp = Timestamp.fromDate(closeDate);
    setTemporaryCloseUntil(newTimestamp);
  };

  const handleSaveAll = () => {
    onSave({ sellerProfile: {
      manualStatus,
      temporaryCloseUntil: temporaryCloseUntil && temporaryCloseUntil.toMillis() > Date.now() ? temporaryCloseUntil : null,
      workingDays,
      shifts
    }});
  };

  const isTemporarilyClosed = temporaryCloseUntil && temporaryCloseUntil.toMillis() > Date.now();

  return (
    <div className="space-y-6">
       <Card className="p-4">
          <h2 className="text-lg font-bold text-foreground mb-1">
            Estado del Local
          </h2>
          <p className="text-xs text-muted-foreground mb-4">
            Controlá si tu local está abierto o cerrado
          </p>

          <div className="bg-muted/30 rounded-lg p-3 mb-3">
             <div className="flex items-center justify-between mb-2">
               <h3 className="text-sm font-semibold text-foreground">
                Local Abierto Manualmente
              </h3>
               <Switch
                id="manual-status-switch"
                checked={manualStatus === 'open'}
                onCheckedChange={(checked) => setManualStatus(checked ? 'open' : 'closed')}
              />
            </div>
             <p className="text-xs text-muted-foreground leading-relaxed">
              Abrí o cerrá tu tienda al instante, ignorando los horarios.
            </p>
          </div>
          
          {manualStatus === 'open' && (
            <div className="bg-muted/30 rounded-lg p-3">
                 <h3 className="text-sm font-semibold text-foreground mb-1">
                    Cierre Temporal
                  </h3>
                 <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                    {isTemporarilyClosed 
                        ? `Cerrado hasta las ${temporaryCloseUntil.toDate().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}.`
                        : '¿Necesitás un descanso? Cerrá tu local temporalmente.'
                    }
                </p>
                
                {isTemporarilyClosed ? (
                     <Button size="sm" variant="destructive" className="w-full text-xs" onClick={() => setTemporaryCloseUntil(null)}>Reabrir ahora</Button>
                ) : (
                <>
                  <div className="grid grid-cols-3 gap-2">
                      <Button size="sm" variant="outline" className="text-xs py-2 px-3 h-auto" onClick={() => handleTemporaryClose(1)}>Cerrar 1h</Button>
                      <Button size="sm" variant="outline" className="text-xs py-2 px-3 h-auto" onClick={() => handleTemporaryClose(3)}>Cerrar 3h</Button>
                      <Button size="sm" variant="outline" className="text-xs py-2 px-3 h-auto" onClick={() => handleTemporaryClose(6)}>Cerrar 6h</Button>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <Label htmlFor="custom-close-time" className="text-xs text-muted-foreground whitespace-nowrap">Reabrir a las:</Label>
                      <Select onValueChange={handleCustomTemporaryClose}>
                          <SelectTrigger className="h-8 text-xs py-1.5 px-2">
                              <SelectValue placeholder="Hora" />
                          </SelectTrigger>
                          <SelectContent>
                              {timeOptions.map(time => <SelectItem key={time} value={time} className="text-xs">{time}</SelectItem>)}
                          </SelectContent>
                      </Select>
                  </div>
                </>
                )}
            </div>
          )}
        </Card>

      <Card className="p-4">
        <h2 className="text-lg font-bold text-foreground mb-3">
          Horario de Atención Semanal
        </h2>
            
        <div className="mb-4">
             <Label className="text-sm font-semibold text-foreground mb-2 block">Días Laborables</Label>
             <div className="grid grid-cols-4 gap-2">
                {dayOrder.map(day => (
                    <Button
                        key={day}
                        variant={workingDays.includes(day) ? "default" : "outline"}
                        onClick={() => handleDayToggle(day)}
                        className="text-xs h-auto py-2 px-1 font-semibold"
                    >
                        {dayTranslations[day].substring(0,3)}
                    </Button>
                ))}
             </div>
        </div>

        <div className="space-y-3">
        {dayOrder.filter(day => workingDays.includes(day)).map(day => (
            <div key={day}>
                <h3 className="text-sm font-semibold text-foreground mb-2">{dayTranslations[day]}</h3>
                <div className="space-y-2">
                    {shifts.map((shift, index) => shift.day === day && (
                        <div key={index} className="flex items-center gap-2">
                            <Select value={shift.opening} onValueChange={(val) => handleShiftChange(index, 'opening', val)}>
                                <SelectTrigger className="h-8 text-xs py-1.5 px-2 flex-1 min-w-0"><SelectValue /></SelectTrigger>
                                <SelectContent>{timeOptions.map(time => <SelectItem key={time} value={time} className="text-xs">{time}</SelectItem>)}</SelectContent>
                            </Select>
                            <span className="text-muted-foreground text-xs">-</span>
                             <Select value={shift.closing} onValueChange={(val) => handleShiftChange(index, 'closing', val)}>
                                <SelectTrigger className="h-8 text-xs py-1.5 px-2 flex-1 min-w-0"><SelectValue /></SelectTrigger>
                                <SelectContent>{timeOptions.map(time => <SelectItem key={time} value={time} className="text-xs">{time}</SelectItem>)}</SelectContent>
                            </Select>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleRemoveShift(index)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                     <Button variant="link" size="sm" className="h-auto p-0 text-xs text-primary gap-1.5 hover:text-primary/90" onClick={() => handleAddShift(day)}>
                        <Plus className="h-3.5 w-3.5" />
                        Añadir Turno
                    </Button>
                </div>
            </div>
        ))}
        </div>
        
        <Button onClick={handleSaveAll} className="w-full mt-4 text-sm py-2.5">Guardar Horarios</Button>
      </Card>
    </div>
  );
}
