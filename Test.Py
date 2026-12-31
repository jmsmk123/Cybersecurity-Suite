###Test Test Test###

tennis_balls = {"Penn": 1, "Wilson": 1, "Dunlop": 4, "Head": 2, "Babolat": 3}
ski_poles = {"Leki": 3, "Black Diamond": 1, "Komperdell": 2}

if len(tennis_balls) > 0:
    print("There are tennis balls available.")

if len(tennis_balls) == 0:
    print("Test Failed, you go home.")

if len(ski_poles) > 0:
    print("There are ski poles available.")

if len(ski_poles) == 0:
    print("Leave my store please.")

if len(tennis_balls) > 0 and len(ski_poles) > 0:
    print("Holy Moly Guacomole! We're rich!")

print("Tennis balls:", sum(tennis_balls.values()))
print("Ski poles:", sum(ski_poles.values()))
