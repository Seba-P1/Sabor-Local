
"use client";

import { useState, useEffect } from "react";
import type { Seller, DayOfWeek, TimeShift, UserProfile } from "@/types";
import { Button } from "./ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./ui/card";
import { Switch } from "./ui/switch";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";
import { Clock, PlusCircle, Trash2 } from "lucide-react";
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
    // If a temporary closure has expired, clear it.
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
    onSave({ sellerProfile: { temporaryCloseUntil: newCloseUntil }});
  };
  
  const handleCustomTemporaryClose = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const now = new Date();
    const closeDate = new Date(now);
    closeDate.setHours(hours, minutes, 0, 0);
    if(closeDate < now) { // If time is for the next day
      closeDate.setDate(closeDate.getDate() + 1);
    }
    const newTimestamp = Timestamp.fromDate(closeDate);
    setTemporaryCloseUntil(newTimestamp);
    onSave({ sellerProfile: { temporaryCloseUntil: newTimestamp } });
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
  const storeStatus = manualStatus === 'open' && !isTemporarilyClosed ? 'Abierto' : 'Cerrado';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Estado Actual del Local</CardTitle>
          <CardDescription>
            Controla si tu local está abierto o cerrado para recibir pedidos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="manual-status-switch" className="text-base">
                {manualStatus === 'open' ? 'Local Abierto Manualmente' : 'Local Cerrado Manualmente'}
              </Label>
              <p className="text-sm text-muted-foreground">
                Usa este interruptor para abrir o cerrar tu tienda al instante, ignorando los horarios.
              </p>
            </div>
            <Switch
              id="manual-status-switch"
              checked={manualStatus === 'open'}
              onCheckedChange={(checked) => setManualStatus(checked ? 'open' : 'closed')}
            />
          </div>
          {manualStatus === 'open' && (
            <Card className="bg-muted/30">
                 <CardHeader>
                    <CardTitle className="text-md">Cierre Temporal</CardTitle>
                    <CardDescription className="text-sm">
                        {isTemporarilyClosed 
                            ? `Tu local está cerrado temporalmente y reabrirá a las ${temporaryCloseUntil.toDate().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`
                            : '¿Necesitas tomarte un descanso? Cierra tu local por un tiempo determinado.'
                        }
                    </CardDescription>
                 </CardHeader>
                 <CardContent>
                    {isTemporarilyClosed ? (
                         <Button variant="destructive" onClick={() => setTemporaryCloseUntil(null)}>Reabrir ahora</Button>
                    ) : (
                    <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleTemporaryClose(1)}>Cerrar 1h</Button>
                        <Button size="sm" variant="outline" onClick={() => handleTemporaryClose(3)}>Cerrar 3h</Button>
                        <Button size="sm" variant="outline" onClick={() => handleTemporaryClose(6)}>Cerrar 6h</Button>
                        <div className="flex items-center gap-2">
                           <Label htmlFor="custom-close-time" className="text-sm">Reabrir a las:</Label>
                            <Select onValueChange={handleCustomTemporaryClose}>
                                <SelectTrigger className="w-[120px]">
                                    <SelectValue placeholder="Hora" />
                                </SelectTrigger>
                                <SelectContent>
                                    {timeOptions.map(time => <SelectItem key={time} value={time}>{time}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    )}
                 </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Horario de Atención Semanal</CardTitle>
          <CardDescription>
            Define los días y turnos en que tu local está abierto para recibir pedidos. Si no defines horarios, tu local solo abrirá o cerrará con el interruptor manual.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div>
                 <Label className="text-base font-medium">Días Laborables</Label>
                 <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2 mt-2">
                    {dayOrder.map(day => (
                        <Button
                            key={day}
                            variant={workingDays.includes(day) ? "default" : "outline"}
                            onClick={() => handleDayToggle(day)}
                            className="text-xs sm:text-sm"
                        >
                            {dayTranslations[day].substring(0,3)}
                        </Button>
                    ))}
                 </div>
            </div>
            
            {workingDays.length > 0 && <Separator />}

            <div className="space-y-4">
            {dayOrder.filter(day => workingDays.includes(day)).map(day => (
                <div key={day}>
                    <h4 className="font-semibold mb-2">{dayTranslations[day]}</h4>
                    <div className="space-y-3 pl-4 border-l-2 border-border">
                        {shifts.map((shift, index) => shift.day === day && (
                            <div key={index} className="flex items-center gap-2 p-2 bg-muted rounded-md">
                                <Select value={shift.opening} onValueChange={(val) => handleShiftChange(index, 'opening', val)}>
                                    <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
                                    <SelectContent>{timeOptions.map(time => <SelectItem key={time} value={time}>{time}</SelectItem>)}</SelectContent>
                                </Select>
                                <span>-</span>
                                 <Select value={shift.closing} onValueChange={(val) => handleShiftChange(index, 'closing', val)}>
                                    <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
                                    <SelectContent>{timeOptions.map(time => <SelectItem key={time} value={time}>{time}</SelectItem>)}</SelectContent>
                                </Select>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveShift(index)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </div>
                        ))}
                         <Button variant="outline" size="sm" onClick={() => handleAddShift(day)}>
                            <PlusCircle className="mr-2 h-4 w-4" />
                            Añadir Turno
                        </Button>
                    </div>
                </div>
            ))}
            </div>
        </CardContent>
        <CardFooter>
            <Button onClick={handleSaveAll} className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600">Guardar Horarios</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
