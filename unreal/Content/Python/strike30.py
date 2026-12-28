"""Strata II. Units are fractions of the arrival rig span. No Editor dependency."""
from math import cos, sin, pi, exp

def course(n):
    # The pickup starts at the collar and tracks the discharge out of the gap.
    if n<38:
        u=n/37
        # Reveal the gap before the first peak at frame 27.
        v=min(1.,max(0.,(u-.12)/.82))
        v=v*v*(3.-2.*v)
        return (.87-.84*u,.32+.29*u,-.21+.42*u),(.58-.69*v,-.14*v,.01+.09*v),-18+24*u,53+10*v
    u=(n-38)/57
    return (-.31+.48*u,.84+1.21*u*u,.22-.39*u),(0,-.21,-.05),14*(1-u),58+8*u

def towers():
    for row in range(5):
        for side in (-1,1):
            yield (side*(.56+.12*sin(row*2.9)),-row*.74,.17*sin(2*row)),side,1.48+.19*sin(row*2.8)

def charge(n,row):
    return exp(-((n-27-row*8)/7)**2)+.54*exp(-((n-74+row*4)/8)**2)

def lightning(n,row,k):
    # Interpolated jagged centreline. Adjacent spans meet exactly.
    u=k/32
    q=pi*u
    t=n*.59+row*3
    scale=sin(q)
    return ((2*u-1)*(.56+.12*sin(row*2.9)),
            -row*.74+scale*(.064*sin(9*q+t)+.016*cos(28*q-t)),
            .17*sin(2*row)+scale*(.083*cos(7*q+t)+.042*sin(17*q-t)+.14))

# Six finer leaders per span. They branch at an existing knot, never in midair.
def leader(n,row,twig,k):
    u=k/7
    a=lightning(n,row,6+4*twig)
    seed=n*.39+row*2.4+twig*3.6
    s=1 if twig%2 else -1
    return (a[0]+s*u*(.032+.044*sin(seed+u*3))+.012*sin(k*7.1),
            a[1]+u*(.052*cos(seed)+.027*sin(9*u+seed)),
            a[2]+s*u*(.09+.044*sin(2.1*seed)+.016*sin(k*4.1)))

def voltage(n,row,twig):
    p=charge(n,row)
    return p*(.61+.39*cos(n*.78+twig*4.26+row))
