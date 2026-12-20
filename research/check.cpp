#include <algorithm>
#include <cmath>
#include <cstdio>
using std::max;
#include "Luminis.hlsli"
int main(){
 int n=0;
 for(int i=0;i<=400;i++) for(int a=0;a<=100;a++){
  float l=i/100.f, alpha=a/100.f;
  float f=XLConversion(l,l,l,.7f,1.f,alpha);
  double expected=(1-a/100.)*max(0.,1.-.003*i);
  if(std::abs(f-expected)>1e-6 || std::abs(XLRemainingDiffuse(.8f,f)-.8*max(.0001,1.-expected))>1e-6 || std::abs(XLAddEmission(.1f,.6f,f)-(.1+.6*expected))>1e-6)return 1;
  n++;
 }
 for(int i=0;i<3;i++){
  double w[]={.29891,.58661,.11448};
  if(std::abs(XLConversion(i==0,i==1,i==2,.7f,1.f,0.f)-(1-.3*w[i]))>1e-6)return 2;
 }
 printf("%d neutral light/mask pairs and 3 primaries passed\n",n);
}
